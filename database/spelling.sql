create function chaos_private.one_edit(a text,b text) returns boolean language plpgsql immutable set search_path='' as $$ declare i int; begin if a=b then return true; end if; if abs(char_length(a)-char_length(b))>1 then return false; end if; if char_length(a)=char_length(b) then return (select count(*) from generate_series(1,char_length(a)) x where substr(a,x,1)<>substr(b,x,1))=1; end if; if char_length(a)<char_length(b) then return chaos_private.one_edit(b,a); end if; for i in 1..char_length(a) loop if overlay(a placing '' from i for 1)=b then return true; end if; end loop; return false; end $$;
revoke all on function chaos_private.one_edit(text,text) from public,anon,authenticated;
grant execute on function chaos_private.one_edit(text,text) to service_role;
create or replace function chaos_private.clean_text(v text) returns boolean language sql immutable set search_path='' as $$ select not (lower(coalesce(v,'')) ~ '(^|[^a-z])(fuck[a-z]*|shit[a-z]*|bitch[a-z]*|cunt[a-z]*|asshole[a-z]*|dickhead[a-z]*)([^a-z]|$)' or lower(coalesce(v,'')) ~ '(^|[^a-z])f[ ._-]+u[ ._-]+c[ ._-]+k([^a-z]|$)') $$;
insert into chaos_private.word_bank(category,word) select category,chaos_private.normalise(word) from (values ('an animal','dolphin'),('an animal','dingo'),('an animal','echidna'),('an animal','quokka'),('an animal','wombat'),('an animal','platypus'),('an animal','bilby'),('an animal','bandicoot'),('an animal','cassowary'),('an animal','cockatoo'),('a food','avocado'),('a food','dumpling'),('a food','doughnut'),('a food','pancake'),('a food','waffle'),('a food','mango'),('a food','papaya'),('a sport','netball'),('a sport','cricket'),('a sport','hockey'),('a sport','badminton'),('a colour','turquoise'),('a colour','magenta'),('a colour','lavender'),('a colour','maroon'),('a country','Australia'),('a country','New Zealand'),('a country','Singapore'),('a country','Indonesia')) as x(category,word) on conflict do nothing;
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
 return jsonb_build_object('reveal_position',coalesce(rd.reveal_position,0),'phase',r.phase,'round',case when rd.id is null then null else jsonb_build_object('id',rd.id,'number',rd.number,'letter',rd.letter,'ends_at',rd.ends_at) end,'server_time',clock_timestamp(),'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label) order by position) from chaos_private.categories where round_id=rd.id),'[]'::jsonb),'answers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'category_id',category_id,'answer',answer,'points',points)) from chaos_private.answers where round_id=rd.id and (r.phase='reveal' and verdict='accepted' and category_id in (select id from chaos_private.categories where round_id=rd.id and position<=rd.reveal_position))),'[]'::jsonb),'scores',coalesce((select jsonb_agg(jsonb_build_object('nickname',q.nickname,'points',q.points) order by q.points desc,q.nickname) from (select pl.nickname,coalesce(sum(an.points) filter(where r.phase<>'reveal' or an.round_id<>rd.id),0) points from chaos_private.players pl left join chaos_private.answers an on an.player_id=pl.id where pl.room_id=r.id and r.mode='individual' group by pl.id,pl.nickname union all select t.name,coalesce(sum(an.points) filter(where r.phase<>'reveal' or an.round_id<>rd.id),0) from chaos_private.teams t left join chaos_private.answers an on an.team_id=t.id where t.room_id=r.id and r.mode='team' group by t.id,t.name) q),'[]'::jsonb));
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
revoke all on function public.chaos_game(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.chaos_game(uuid,text,jsonb) to service_role;
grant select,insert,update on chaos_private.rounds,chaos_private.categories,chaos_private.answers to service_role;
