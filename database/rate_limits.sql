create table chaos_private.request_limits(actor uuid not null, bucket text not null, window_start timestamptz not null, hits integer not null, primary key(actor,bucket,window_start));
alter table chaos_private.request_limits enable row level security;
revoke all on chaos_private.request_limits from public,anon,authenticated;
grant select,insert,update on chaos_private.request_limits to service_role;
create function public.chaos_rate_limit(actor_id uuid, bucket_name text) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; lim integer;
begin
if actor_id is null or bucket_name not in ('join','create','state','answer','control') then return false; end if;
lim:=case bucket_name when 'join' then 10 when 'create' then 5 when 'state' then 60 when 'answer' then 120 else 60 end;
insert into chaos_private.request_limits(actor,bucket,window_start,hits) values(actor_id,bucket_name,date_trunc('minute',clock_timestamp()),1) on conflict(actor,bucket,window_start) do update set hits=chaos_private.request_limits.hits+1 returning hits into n;
return n<=lim;
end $$;
revoke all on function public.chaos_rate_limit(uuid,text) from public,anon,authenticated;
grant execute on function public.chaos_rate_limit(uuid,text) to service_role;