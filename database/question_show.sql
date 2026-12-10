-- Backward-compatible question show. Old multi-category rounds retain their rules.
alter table chaos_private.rounds add column if not exists show_mode boolean not null default false;
alter table chaos_private.rounds add column if not exists show_cards jsonb not null default '[]'::jsonb;
alter table chaos_private.rounds add column if not exists bonus_answer_id uuid;
create or replace function chaos_private.game_legacy(actor uuid, action text, payload jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare expected integer; actual integer; r chaos_private.rooms%rowtype; rd chaos_private.rounds%rowtype; p chaos_private.players%rowtype; c uuid; a text; labels jsonb; n int; letter text; host boolean;
begin
if actor is null then raise exception 'Authentication required'; end if;
select * into r from chaos_private.rooms where id=(payload->>'room_id')::uuid and expires_at>now() for update;
if r.id is null then raise exception 'Room unavailable'; end if;
host:=r.host_id=actor;
select * into p from chaos_private.players where room_id=r.id and user_id=actor;
if not host and p.id is null then raise exception 'Room unavailable'; end if;
select * into rd from chaos_private.rounds where room_id=r.id order by number desc limit 1;
if action='display' then
 if not host then raise exception 'Room unavailable'; end if;
 return jsonb_build_object('reveal_position',coalesce(rd.reveal_position,0),'phase',r.phase,'round',case when rd.id is null then null else jsonb_build_object('id',rd.id,'number',rd.number,'letter',rd.letter,'ends_at',rd.ends_at) end,'server_time',clock_timestamp(),'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label) order by position) from chaos_private.categories where round_id=rd.id),'[]'::jsonb),'answers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'category_id',category_id,'answer',answer,'points',points)) from chaos_private.answers where round_id=rd.id and (r.phase='reveal' and verdict='accepted' and category_id in (select id from chaos_private.categories where round_id=rd.id and position<=rd.reveal_position))),'[]'::jsonb),'scores',coalesce((select jsonb_agg(jsonb_build_object('nickname',q.nickname,'points',q.points) order by q.points desc,q.nickname) from (select pl.nickname,coalesce(sum(an.points) filter(where r.phase<>'reveal' or an.round_id<>rd.id),0) points from chaos_private.players pl left join chaos_private.answers an on an.player_id=pl.id where pl.room_id=r.id and r.mode='individual' group by pl.id,pl.nickname union all select t.name,coalesce(sum(an.points) filter(where r.phase<>'reveal' or an.round_id<>rd.id),0) from chaos_private.teams t left join chaos_private.answers an on an.team_id=t.id where t.room_id=r.id and r.mode='team' group by t.id,t.name) q),'[]'::jsonb));
elsif action='start' then
 if not host or r.phase not in ('lobby','leaderboard')  then raise exception 'Cannot start'; end if;
 if r.mode='team' and exists(select 1 from chaos_private.players where room_id=r.id and team_id is null) then raise exception 'Assign all players to teams'; end if;
 n:=coalesce(rd.number,0)+1;
 if n>r.round_count then raise exception 'Game complete'; end if;
 labels:=payload->'categories';
 if jsonb_typeof(labels) is distinct from 'array' then raise exception 'Invalid categories'; end if;
 if jsonb_array_length(labels) not between 1 and 12 then raise exception 'Invalid categories'; end if;
 if exists(select 1 from jsonb_array_elements(labels) x where jsonb_typeof(x)<>'string' or char_length(trim(x#>>'{}')) not between 1 and 100 or not chaos_private.clean_text(x#>>'{}')) then raise exception 'Invalid categories'; end if;
 letter:=substr('ABCDEFGHIJKLMNOPRSTUVW',1+floor(random()*21)::int,1);
 insert into chaos_private.rounds(room_id,number,letter,starts_at,ends_at) values(r.id,n,letter,clock_timestamp(),clock_timestamp()+make_interval(secs=>r.duration_seconds)) returning * into rd;
 insert into chaos_private.categories(round_id,position,label) select rd.id,ordinality::int,trim(value) from jsonb_array_elements_text(labels) with ordinality;
 update chaos_private.rooms set phase='playing' where id=r.id returning * into r;
elsif action='answer' then
 if p.id is null or r.phase<>'playing' or rd.id is null or clock_timestamp()>=rd.ends_at then raise exception 'Round closed'; end if;
 c:=(payload->>'category_id')::uuid; a:=trim(coalesce(payload->>'answer',''));
 if char_length(a)>120 or a ~ '[[:cntrl:]]' or not chaos_private.clean_text(a) then raise exception 'Invalid answer'; end if;
 if not exists(select 1 from chaos_private.categories where id=c and round_id=rd.id) then raise exception 'Invalid category'; end if;
 if r.mode='team' then
 if p.team_id is null then raise exception 'Team required'; end if;
 expected:=coalesce((payload->>'revision')::integer,0);
 select coalesce(max(revision),0) into actual from chaos_private.answers where round_id=rd.id and category_id=c and team_id=p.team_id;
 if expected<>actual then raise exception 'Answer changed by teammate'; end if;
 end if;
 insert into chaos_private.answers(room_id,round_id,category_id,player_id,team_id,answer) values(r.id,rd.id,c,case when r.mode='individual' then p.id end,case when r.mode='team' then p.team_id end,a) on conflict(round_id,category_id,player_id,team_id) do update set answer=excluded.answer,revision=chaos_private.answers.revision+1,updated_at=clock_timestamp();
elsif action='review' then
 if not host or r.phase<>'playing' or clock_timestamp()<rd.ends_at then raise exception 'Cannot review'; end if;
 update chaos_private.answers set verdict='rejected' where round_id=rd.id and (answer='' or upper(left(answer,1))<>rd.letter);
 update chaos_private.answers an set verdict='accepted' from chaos_private.categories ca where an.round_id=rd.id and an.category_id=ca.id and an.verdict='pending' and exists(select 1 from chaos_private.word_bank wb where wb.category=lower(trim(ca.label)) and (wb.word=chaos_private.normalise(an.answer) or (char_length(wb.word)>=5 and upper(left(wb.word,1))=upper(left(an.answer,1)) and chaos_private.one_edit(wb.word,chaos_private.normalise(an.answer)))));
 update chaos_private.rooms set phase='review' where id=r.id returning * into r;
elsif action='judge' then
 if not host or r.phase<>'review' or payload->>'verdict' not in ('accepted','rejected') then raise exception 'Cannot judge'; end if;
 update chaos_private.answers set verdict=payload->>'verdict' where id=(payload->>'answer_id')::uuid and round_id=rd.id;
elsif action='score' then
 if not host or r.phase<>'review' or exists(select 1 from chaos_private.answers where round_id=rd.id and verdict='pending') then raise exception 'Review incomplete'; end if;
 update chaos_private.answers a set points=case when a.verdict='accepted' and not exists(select 1 from chaos_private.answers b where b.round_id=a.round_id and b.category_id=a.category_id and b.id<>a.id and b.verdict='accepted' and chaos_private.normalise(b.answer)=chaos_private.normalise(a.answer)) then coalesce((r.scoring->>'unique')::int,1) when a.verdict='accepted' then coalesce((r.scoring->>'duplicate')::int,0) else 0 end where a.round_id=rd.id;
 update chaos_private.rounds set reveal_position=1 where id=rd.id returning * into rd;
 update chaos_private.rooms set phase='reveal' where id=r.id returning * into r;
elsif action='advance' then
 if not host or r.phase<>'reveal' then raise exception 'Cannot advance'; end if;
 if rd.reveal_position >= (select count(*) from chaos_private.categories where round_id=rd.id) then
 update chaos_private.rooms set phase=case when rd.number=r.round_count then 'finished' else 'leaderboard' end where id=r.id returning * into r;
 else update chaos_private.rounds set reveal_position=reveal_position+1 where id=rd.id returning * into rd; end if;
elsif action<>'state' then raise exception 'Unknown action'; end if;
return jsonb_build_object('personal_points',case when p.id is null then null else coalesce((select sum(points) from chaos_private.answers where (r.phase<>'reveal' or round_id<>rd.id) and room_id=r.id and (player_id=p.id or (p.team_id is not null and team_id=p.team_id))),0) end,'reveal_position',coalesce(rd.reveal_position,0),'phase',r.phase,'round',case when rd.id is null then null else jsonb_build_object('id',rd.id,'number',rd.number,'letter',rd.letter,'ends_at',rd.ends_at) end,'server_time',clock_timestamp(),'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label) order by position) from chaos_private.categories where round_id=rd.id),'[]'::jsonb),'answers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'category_id',category_id,'player_id',player_id,'team_id',team_id,'revision',revision,'answer',answer,'verdict',verdict,'points',points)) from chaos_private.answers where round_id=rd.id and (player_id=p.id or (p.team_id is not null and team_id=p.team_id) or (host and r.phase='review') or (r.phase in ('leaderboard','finished') and verdict='accepted') or (r.phase='reveal' and verdict='accepted' and category_id in (select id from chaos_private.categories where round_id=rd.id and position<=rd.reveal_position)))),'[]'::jsonb),'scores',coalesce((select jsonb_agg(jsonb_build_object('nickname',q.nickname,'points',q.points) order by q.points desc,q.nickname) from (select pl.nickname,coalesce(sum(an.points) filter(where r.phase<>'reveal' or an.round_id<>rd.id),0) points from chaos_private.players pl left join chaos_private.answers an on an.player_id=pl.id where pl.room_id=r.id and r.mode='individual' group by pl.id,pl.nickname union all select t.name,coalesce(sum(an.points) filter(where r.phase<>'reveal' or an.round_id<>rd.id),0) from chaos_private.teams t left join chaos_private.answers an on an.team_id=t.id where t.room_id=r.id and r.mode='team' group by t.id,t.name) q),'[]'::jsonb));
end $$;
revoke all on function chaos_private.game_legacy(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function chaos_private.game_legacy(uuid,text,jsonb) to service_role;
grant select,insert,update on chaos_private.rounds,chaos_private.categories,chaos_private.answers to service_role;

-- Private implementation has no client grants. All actions share the existing room lock.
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
 if action='show_start' then
  if not host or r.phase not in ('lobby','leaderboard') then raise exception 'Cannot start'; end if;
  if jsonb_typeof(payload->'categories') is distinct from 'array' then raise exception 'Invalid categories'; end if;
  if jsonb_array_length(payload->'categories')<>1 then raise exception 'Invalid categories'; end if;
  if not exists(select 1 from chaos_private.players where room_id=r.id) then raise exception 'No players'; end if;
  result:=chaos_private.game_legacy(actor,'start',payload);
  update chaos_private.rounds set show_mode=true where id=(result->'round'->>'id')::uuid returning * into rd;
  return result || jsonb_build_object('show_mode',true,'show_total',0);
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
 elsif action in ('answer','review','state','display') then
  result:=chaos_private.game_legacy(actor,action,payload);
 else raise exception 'Unknown action';
 end if;
 -- Re-read authoritative phase and round after mutations. Never return future cards
 -- or a raw answer list during the show; only the current card is public.
 select * into r from chaos_private.rooms where id=r.id;
 select * into rd from chaos_private.rounds where id=rd.id;
 result:=result||jsonb_build_object('show_mode',true,'show_total',jsonb_array_length(rd.show_cards),'reveal_position',rd.reveal_position);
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
