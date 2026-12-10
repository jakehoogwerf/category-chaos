create function chaos_private.clean_text(v text) returns boolean language sql immutable set search_path='' as $$ select not (lower(translate(coalesce(v,''),'013457@$','oieast as')) ~ '(^|[^a-z])(fuck[a-z]*|shit[a-z]*|bitch[a-z]*|cunt[a-z]*|asshole[a-z]*|dickhead[a-z]*)([^a-z]|$)' or regexp_replace(lower(coalesce(v,'')),'[^a-z]','','g') ~ '(fuck|shit|cunt|asshole|dickhead)') $$;
revoke all on function chaos_private.clean_text(text) from public,anon,authenticated;
grant execute on function chaos_private.clean_text(text) to service_role;
create or replace function chaos_private.lobby_action(actor uuid, action text, payload jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare r chaos_private.rooms%rowtype; p chaos_private.players%rowtype; code text; nick text; i int; u int; d int; chosen uuid;
begin
if actor is null then raise exception 'Authentication required'; end if;
if action='create' then
 u:=coalesce((payload->>'unique')::int,1); d:=coalesce((payload->>'duplicate')::int,0);
 if u not between 1 and 10 or d not between 0 and u then raise exception 'Invalid scoring'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
 if (select count(*) from chaos_private.rooms where host_id=actor and expires_at>now())>=3 then raise exception 'Room limit reached'; end if;
 for i in 1..20 loop
 code:=lpad(floor(random()*1000000)::int::text,6,'0');
 insert into chaos_private.rooms(pin,host_id,mode,duration_seconds,round_count,scoring) values(code,actor,coalesce(payload->>'mode','individual'),coalesce((payload->>'duration')::int,60),coalesce((payload->>'rounds')::int,5),jsonb_build_object('unique',u,'duplicate',d)) on conflict(pin) do nothing returning * into r;
 exit when r.id is not null;
 end loop;
 if r.id is null then raise exception 'Could not allocate PIN'; end if;
elsif action='join' then
 select * into r from chaos_private.rooms where pin=payload->>'pin' and expires_at>now() for update;
 if r.id is null then raise exception 'Room unavailable'; end if;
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
 insert into chaos_private.players(room_id,user_id,nickname,avatar,team_id) values(r.id,actor,nick,case when payload->>'avatar' in ('blob','mush','bat','robot','kraken','phoenix','void') then payload->>'avatar' else 'blob' end,chosen) returning * into p;
 end if;
elsif action='state' then
 select * into r from chaos_private.rooms where id=(payload->>'room_id')::uuid and expires_at>now();
 if r.id is null or (r.host_id<>actor and not exists(select 1 from chaos_private.players where room_id=r.id and user_id=actor)) then raise exception 'Room unavailable'; end if;
else raise exception 'Unknown action'; end if;
return jsonb_build_object('room_id',r.id,'pin',r.pin,'phase',r.phase,'mode',r.mode,'duration',r.duration_seconds,'rounds',r.round_count,'scoring',r.scoring,'is_host',r.host_id=actor,'players',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nickname',nickname,'avatar',avatar,'team_id',team_id) order by nickname) from chaos_private.players where room_id=r.id),'[]'::jsonb));
end $$;
revoke all on function chaos_private.lobby_action(uuid,text,jsonb) from public,anon,authenticated;
grant usage on schema chaos_private to service_role;
grant select,insert,update on chaos_private.rooms,chaos_private.players to service_role;
grant execute on function chaos_private.lobby_action(uuid,text,jsonb) to service_role;

create or replace function public.chaos_game(actor uuid, action text, payload jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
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
 return jsonb_build_object('phase',r.phase,'round',case when rd.id is null then null else jsonb_build_object('id',rd.id,'number',rd.number,'letter',rd.letter,'ends_at',rd.ends_at) end,'server_time',clock_timestamp(),'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label) order by position) from chaos_private.categories where round_id=rd.id),'[]'::jsonb),'answers','[]'::jsonb,'scores',coalesce((select jsonb_agg(jsonb_build_object('nickname',q.nickname,'points',q.points) order by q.points desc,q.nickname) from (select pl.nickname,coalesce(sum(an.points),0) points from chaos_private.players pl left join chaos_private.answers an on an.player_id=pl.id where pl.room_id=r.id and r.mode='individual' group by pl.id,pl.nickname union all select t.name,coalesce(sum(an.points),0) from chaos_private.teams t left join chaos_private.answers an on an.team_id=t.id where t.room_id=r.id and r.mode='team' group by t.id,t.name) q),'[]'::jsonb));
elsif action='start' then
 if not host or r.phase not in ('lobby','leaderboard')  then raise exception 'Cannot start'; end if;
 if r.mode='team' and exists(select 1 from chaos_private.players where room_id=r.id and team_id is null) then raise exception 'Assign all players to teams'; end if;
 n:=coalesce(rd.number,0)+1;
 if n>r.round_count then raise exception 'Game complete'; end if;
 labels:=payload->'categories';
 if jsonb_typeof(labels) is distinct from 'array' then raise exception 'Invalid categories'; end if;
 if jsonb_array_length(labels) not between 3 and 12 then raise exception 'Invalid categories'; end if;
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
 update chaos_private.answers an set verdict='accepted' from chaos_private.categories ca where an.round_id=rd.id and an.category_id=ca.id and an.verdict='pending' and exists(select 1 from chaos_private.word_bank wb where wb.category=lower(trim(ca.label)) and wb.word=chaos_private.normalise(an.answer));
 update chaos_private.rooms set phase='review' where id=r.id returning * into r;
elsif action='judge' then
 if not host or r.phase<>'review' or payload->>'verdict' not in ('accepted','rejected') then raise exception 'Cannot judge'; end if;
 update chaos_private.answers set verdict=payload->>'verdict' where id=(payload->>'answer_id')::uuid and round_id=rd.id;
elsif action='score' then
 if not host or r.phase<>'review' or exists(select 1 from chaos_private.answers where round_id=rd.id and verdict='pending') then raise exception 'Review incomplete'; end if;
 update chaos_private.answers a set points=case when a.verdict='accepted' and not exists(select 1 from chaos_private.answers b where b.round_id=a.round_id and b.category_id=a.category_id and b.id<>a.id and b.verdict='accepted' and chaos_private.normalise(b.answer)=chaos_private.normalise(a.answer)) then coalesce((r.scoring->>'unique')::int,1) when a.verdict='accepted' then coalesce((r.scoring->>'duplicate')::int,0) else 0 end where a.round_id=rd.id;
 update chaos_private.rooms set phase=case when rd.number=r.round_count then 'finished' else 'leaderboard' end where id=r.id returning * into r;
elsif action<>'state' then raise exception 'Unknown action'; end if;
return jsonb_build_object('personal_points',case when p.id is null then null else coalesce((select sum(points) from chaos_private.answers where room_id=r.id and (player_id=p.id or (p.team_id is not null and team_id=p.team_id))),0) end,'phase',r.phase,'round',case when rd.id is null then null else jsonb_build_object('id',rd.id,'number',rd.number,'letter',rd.letter,'ends_at',rd.ends_at) end,'server_time',clock_timestamp(),'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label) order by position) from chaos_private.categories where round_id=rd.id),'[]'::jsonb),'answers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'category_id',category_id,'player_id',player_id,'team_id',team_id,'revision',revision,'answer',answer,'verdict',verdict,'points',points)) from chaos_private.answers where round_id=rd.id and (player_id=p.id or (p.team_id is not null and team_id=p.team_id) or (host and r.phase='review') or (r.phase in ('leaderboard','finished') and verdict='accepted'))),'[]'::jsonb),'scores',coalesce((select jsonb_agg(jsonb_build_object('nickname',q.nickname,'points',q.points) order by q.points desc,q.nickname) from (select pl.nickname,coalesce(sum(an.points),0) points from chaos_private.players pl left join chaos_private.answers an on an.player_id=pl.id where pl.room_id=r.id and r.mode='individual' group by pl.id,pl.nickname union all select t.name,coalesce(sum(an.points),0) from chaos_private.teams t left join chaos_private.answers an on an.team_id=t.id where t.room_id=r.id and r.mode='team' group by t.id,t.name) q),'[]'::jsonb));
end $$;
revoke all on function public.chaos_game(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.chaos_game(uuid,text,jsonb) to service_role;
grant select,insert,update on chaos_private.rounds,chaos_private.categories,chaos_private.answers to service_role;
