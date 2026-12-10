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
