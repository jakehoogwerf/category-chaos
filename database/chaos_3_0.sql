-- 3.0: new character identities, room-local removals and live host controls.
-- Requires the already released student_hosting.sql and teacher password stage.
create table if not exists chaos_private.room_removed_players(
 room_id uuid not null references chaos_private.rooms(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 primary key(room_id,user_id)
);
alter table chaos_private.room_removed_players enable row level security;
revoke all on chaos_private.room_removed_players from public,anon,authenticated;
grant select,insert on chaos_private.room_removed_players to service_role;
grant delete on chaos_private.players to service_role;
CREATE OR REPLACE FUNCTION chaos_private.lobby_action(actor uuid, action text, payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r chaos_private.rooms%rowtype; p chaos_private.players%rowtype; code text; nick text; i int; u int; d int; chosen uuid;
begin
if actor is null then raise exception 'Authentication required'; end if;
if action='create' then
 u:=coalesce((payload->>'unique')::int,1); d:=coalesce((payload->>'duplicate')::int,0);
 if u not between 1 and 10 or d not between 0 and u then raise exception 'Invalid scoring'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
 if (select count(*) from chaos_private.rooms where host_id=actor and expires_at>now() and phase<>'finished')>=3 then raise exception 'Room limit reached'; end if;
 for i in 1..20 loop
 code:=lpad(floor(random()*1000000)::int::text,6,'0');
 insert into chaos_private.rooms(pin,host_id,mode,duration_seconds,round_count,scoring) values(code,actor,coalesce(payload->>'mode','individual'),coalesce((payload->>'duration')::int,60),coalesce((payload->>'rounds')::int,5),jsonb_build_object('unique',u,'duplicate',d)) on conflict(pin) do nothing returning * into r;
 exit when r.id is not null;
 end loop;
 if r.id is null then raise exception 'Could not allocate PIN'; end if;
elsif action='join' then
 select * into r from chaos_private.rooms where pin=payload->>'pin' and expires_at>now() for update;
 if r.id is null then raise exception 'Room unavailable'; end if;
 if exists(select 1 from chaos_private.room_removed_players where room_id=r.id and user_id=actor) then raise exception 'Removed from this room'; end if;
 select * into p from chaos_private.players where room_id=r.id and user_id=actor;
 if p.id is null then
 if r.phase<>'lobby' then raise exception 'Game already started'; end if;
 if (select count(*) from chaos_private.players where room_id=r.id)>=50 then raise exception 'Room full'; end if;
 nick:=trim(coalesce(payload->>'nickname',''));
 if char_length(nick) not between 1 and 24 or nick ~ '[[:cntrl:]]' then raise exception 'Invalid nickname'; end if;
 if not chaos_private.clean_text(nick) then raise exception 'Invalid nickname'; end if;
 if exists(select 1 from chaos_private.players where room_id=r.id and lower(nickname)=lower(nick)) then raise exception 'Nickname taken'; end if;
 if r.mode='team' then
 select t.id into chosen from chaos_private.teams t left join chaos_private.players pl on pl.team_id=t.id where t.room_id=r.id group by t.id order by count(pl.id),t.id limit 1;
 end if;
 insert into chaos_private.players(room_id,user_id,nickname,avatar,team_id) values(r.id,actor,nick,case when payload->>'avatar' in ('blob','mush','bat','robot','kraken','phoenix','void','shark','golem','lion','dragon','duck','ghost','cactus') then payload->>'avatar' else 'blob' end,chosen) returning * into p;
 end if;
elsif action='remove_player' then
 select * into r from chaos_private.rooms where id=(payload->>'room_id')::uuid and expires_at>now() for update;
 if r.id is null or r.host_id<>actor or r.phase<>'lobby' or exists(select 1 from chaos_private.teams where room_id=r.id) then raise exception 'Cannot remove player'; end if;
 select * into p from chaos_private.players where id=(payload->>'player_id')::uuid and room_id=r.id;
 if p.id is null then raise exception 'Cannot remove player'; end if;
 insert into chaos_private.room_removed_players(room_id,user_id) values(r.id,p.user_id) on conflict do nothing;
 delete from chaos_private.players where id=p.id and room_id=r.id;
elsif action='state' then
 select * into r from chaos_private.rooms where id=(payload->>'room_id')::uuid and expires_at>now();
 if r.id is null or (r.host_id<>actor and not exists(select 1 from chaos_private.players where room_id=r.id and user_id=actor)) then raise exception 'Room unavailable'; end if;
else raise exception 'Unknown action'; end if;
return jsonb_build_object('room_id',r.id,'pin',r.pin,'phase',r.phase,'mode',r.mode,'duration',r.duration_seconds,'rounds',r.round_count,'scoring',r.scoring,'is_host',r.host_id=actor,'can_remove_players',r.host_id=actor and r.phase='lobby' and not exists(select 1 from chaos_private.teams where room_id=r.id),'players',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nickname',nickname,'avatar',avatar,'team_id',team_id) order by nickname) from chaos_private.players where room_id=r.id),'[]'::jsonb));
end $function$
;
create or replace function public.chaos_game(actor uuid, action text, payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r chaos_private.rooms%rowtype; rd chaos_private.rounds%rowtype; p chaos_private.players%rowtype;
 host boolean; result jsonb; target chaos_private.answers%rowtype; bonus uuid; cards jsonb:='[]'::jsonb;
 group_card jsonb; feature_ids jsonb; featured_count int; k text; g record; card jsonb;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 select * into r from chaos_private.rooms where id=(payload->>'room_id')::uuid and expires_at>now() for update;
 if r.id is null then raise exception 'Room unavailable'; end if;
 host:=r.host_id=actor;
 select * into p from chaos_private.players where room_id=r.id and user_id=actor;
 if not host and p.id is null then raise exception 'Room unavailable'; end if;
 if action='display' and not host then raise exception 'Room unavailable'; end if;
 select * into rd from chaos_private.rounds where room_id=r.id order by number desc limit 1;
 if action in ('start','show_start') then
  if not host then raise exception 'Cannot start'; end if;
  if jsonb_typeof(payload->'categories') is distinct from 'array' then raise exception 'Invalid categories'; end if;
  if exists(select 1 from jsonb_array_elements_text(payload->'categories') x(label) where not exists(select 1 from chaos_private.approved_categories c where c.label=trim(x.label))) and not chaos_private.teacher_authorized(actor,payload->>'teacher_token') then raise exception 'Teacher password required for custom categories'; end if;
 end if;
 if action='show_start' then
  if not host or r.phase not in ('lobby','leaderboard') then raise exception 'Cannot start'; end if;
  if jsonb_typeof(payload->'categories') is distinct from 'array' then raise exception 'Invalid categories'; end if;
  if jsonb_array_length(payload->'categories')<>1 then raise exception 'Invalid categories'; end if;
  if not exists(select 1 from chaos_private.players where room_id=r.id) then raise exception 'No players'; end if;
  result:=chaos_private.game_legacy(actor,'start',payload);
  update chaos_private.rounds set show_mode=true where id=(result->'round'->>'id')::uuid returning * into rd;
  return result || jsonb_build_object('show_mode',true,'show_total',0,'response_count',0,'response_total',case when r.mode='team' then (select count(distinct team_id) from chaos_private.players where room_id=r.id) else (select count(*) from chaos_private.players where room_id=r.id) end);
 end if;
 if not coalesce(rd.show_mode,false) then
  if action='start' then
   if jsonb_typeof(payload->'categories') is distinct from 'array' then raise exception 'Invalid categories'; end if;
   if jsonb_array_length(payload->'categories') not between 3 and 12 then raise exception 'Invalid categories'; end if;
  end if;
  return chaos_private.game_legacy(actor,action,payload);
 end if;
 if action='start' then raise exception 'Use question start'; end if;
 if action in ('judge','judge_group') then
  if not host or r.phase<>'review' or coalesce(payload->>'verdict','') not in ('accepted','rejected') then raise exception 'Cannot judge'; end if;
  select * into target from chaos_private.answers where id=(payload->>'answer_id')::uuid and round_id=rd.id;
  if target.id is null then raise exception 'Invalid answer'; end if;
  if target.answer='' or upper(left(target.answer,1))<>rd.letter or not chaos_private.clean_text(target.answer) then raise exception 'Invalid answer'; end if;
  if action='judge_group' then
   update chaos_private.answers set verdict=payload->>'verdict' where round_id=rd.id and category_id=target.category_id and chaos_private.normalise(answer)=chaos_private.normalise(target.answer) and answer<>'' and upper(left(answer,1))=rd.letter and chaos_private.clean_text(answer);
  else
   update chaos_private.answers set verdict=payload->>'verdict' where id=target.id;
  end if;
  result:=chaos_private.game_legacy(actor,'state',payload);
 elsif action='score' then
  if not host or r.phase<>'review' then raise exception 'Review incomplete'; end if;
  if exists(select 1 from chaos_private.answers where round_id=rd.id and verdict='pending') then raise exception 'Review incomplete'; end if;
  if payload->>'bonus_id' is not null then
   bonus:=(payload->>'bonus_id')::uuid;
   if not exists(select 1 from chaos_private.answers where id=bonus and round_id=rd.id and verdict='accepted') then raise exception 'Invalid bonus'; end if;
  end if;
  feature_ids:=coalesce(payload->'feature_ids','[]'::jsonb);
  if jsonb_typeof(feature_ids)<>'array' then raise exception 'Invalid highlights'; end if;
  if jsonb_array_length(feature_ids)>3 then raise exception 'Invalid highlights'; end if;
  select count(*) into featured_count from chaos_private.answers where round_id=rd.id and verdict='accepted' and id in (select value::uuid from jsonb_array_elements_text(feature_ids));
  if featured_count<>jsonb_array_length(feature_ids) then raise exception 'Invalid highlights'; end if;
  result:=chaos_private.game_legacy(actor,'score',payload);
  -- Select up to three accepted answer groups. Explicit host highlights take precedence;
  -- fill spare slots with one popular answer and distinctive unique answers.
  for g in
   select chaos_private.normalise(a.answer) as norm,min(a.answer) as label,count(*)::int as copies,max(a.points) as pts,
   bool_or(a.id in (select value::uuid from jsonb_array_elements_text(feature_ids))) as featured
   from chaos_private.answers a where a.round_id=rd.id and a.verdict='accepted'
   group by chaos_private.normalise(a.answer)
   order by featured desc,(count(*)>1) desc,count(*) desc,min(a.answer) limit 3
  loop
   group_card:=jsonb_build_object('kind',case when g.copies>1 then 'duplicate' else 'unique' end,'answer',g.label,'count',g.copies,'points',g.pts);
   cards:=cards||jsonb_build_array(group_card);
  end loop;
  if bonus is not null then
   select * into target from chaos_private.answers where id=bonus;
   update chaos_private.answers set points=points+1 where id=bonus;
   cards:=cards||jsonb_build_array(jsonb_build_object('kind','bonus','answer',target.answer,'count',1,'points',1,'recipient',coalesce((select nickname from chaos_private.players where id=target.player_id),(select name from chaos_private.teams where id=target.team_id),'Player')));
  end if;
  if jsonb_array_length(cards)=0 then cards:=jsonb_build_array(jsonb_build_object('kind','empty','answer','No accepted answers this question','count',0,'points',0)); end if;
  update chaos_private.rounds set show_cards=cards,bonus_answer_id=bonus,reveal_position=1 where id=rd.id returning * into rd;
  result:=chaos_private.game_legacy(actor,'state',payload);
 elsif action='advance' then
  if not host or r.phase<>'reveal' or (payload->>'expected_position')::int is distinct from rd.reveal_position then raise exception 'Cannot advance'; end if;
  if rd.reveal_position>=jsonb_array_length(rd.show_cards) then
   update chaos_private.rooms set phase=case when rd.number=r.round_count then 'finished' else 'leaderboard' end where id=r.id;
  else
   update chaos_private.rounds set reveal_position=reveal_position+1 where id=rd.id returning * into rd;
  end if;
  result:=chaos_private.game_legacy(actor,'state',payload);
 elsif action='close_question' then
  if not host or r.phase<>'playing' or rd.id is null or (payload->>'round_id')::uuid is distinct from rd.id then raise exception 'Cannot review'; end if;
  -- Explicit host confirmation on the UI. The room lock serializes cutoff and answer writes.
  update chaos_private.rounds set ends_at=greatest(starts_at+interval '1 microsecond',least(ends_at,clock_timestamp())) where id=rd.id;
  result:=chaos_private.game_legacy(actor,'review',payload);
 elsif action in ('answer','review','state','display') then
  result:=chaos_private.game_legacy(actor,action,payload);
 else raise exception 'Unknown action';
 end if;
 -- Re-read authoritative phase and round after mutations. Never return future cards
 -- or a raw answer list during the show; only the current card is public.
 select * into r from chaos_private.rooms where id=r.id;
 select * into rd from chaos_private.rounds where id=rd.id;
 result:=result||jsonb_build_object('show_mode',true,'show_total',jsonb_array_length(rd.show_cards),'reveal_position',rd.reveal_position);
 if host and action<>'display' and r.phase='playing' then
  result:=result||jsonb_build_object('response_count',(select count(distinct coalesce(player_id,team_id)) from chaos_private.answers where round_id=rd.id and trim(answer)<>''),'response_total',case when r.mode='team' then (select count(distinct team_id) from chaos_private.players where room_id=r.id) else (select count(*) from chaos_private.players where room_id=r.id) end);
 end if;
 if host and action<>'display' and r.phase='review' then
  result:=result||jsonb_build_object('answers',coalesce((select jsonb_agg(x.value||jsonb_build_object('group_key',chaos_private.normalise(a.answer),'owner_name',coalesce((select nickname from chaos_private.players where id=a.player_id),(select name from chaos_private.teams where id=a.team_id),'Player'),'eligible',a.answer<>'' and upper(left(a.answer,1))=rd.letter and chaos_private.clean_text(a.answer))) from jsonb_array_elements(result->'answers') x join chaos_private.answers a on a.id=(x.value->>'id')::uuid),'[]'::jsonb));
 end if;
 if r.phase='reveal' then
  result:=result||jsonb_build_object('answers','[]'::jsonb,'show_card',rd.show_cards->(rd.reveal_position-1));
 end if;
 return result;
end $$;
revoke all on function public.chaos_game(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.chaos_game(uuid,text,jsonb) to service_role;

