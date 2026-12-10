-- Teacher access: password hash stays in a private schema.
-- A short-lived, unguessable capability is bound to the authenticated guest.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create table if not exists chaos_private.teacher_config (
 singleton boolean primary key default true check(singleton),
 password_hash text not null,
 changed_at timestamptz not null default clock_timestamp()
);
create table if not exists chaos_private.teacher_sessions (
 actor_id uuid primary key references auth.users(id) on delete cascade,
 token_hash text not null,
 expires_at timestamptz not null
);
alter table chaos_private.teacher_config enable row level security;
alter table chaos_private.teacher_sessions enable row level security;
revoke all on chaos_private.teacher_config,chaos_private.teacher_sessions from public,anon,authenticated;
grant select on chaos_private.teacher_config to service_role;
grant select,insert,update,delete on chaos_private.teacher_sessions to service_role;
grant usage on schema extensions to service_role;
grant execute on function extensions.crypt(text,text),extensions.gen_random_bytes(integer),extensions.digest(text,text) to service_role;
create or replace function chaos_private.teacher_lobby(actor uuid,action text,payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare stored_hash text; password text; token text; expires timestamptz; valid boolean;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if action='teacher_unlock' then
  password:=payload->>'password';
  if password is null or octet_length(password) not between 8 and 72 then raise exception 'Incorrect teacher password'; end if;
  select password_hash into stored_hash from chaos_private.teacher_config where singleton;
  if stored_hash is null then raise exception 'Teacher password not configured'; end if;
  if extensions.crypt(password,stored_hash) is distinct from stored_hash then raise exception 'Incorrect teacher password'; end if;
  token:=encode(extensions.gen_random_bytes(32),'hex');
  expires:=clock_timestamp()+interval '1 hour';
  insert into chaos_private.teacher_sessions(actor_id,token_hash,expires_at) values(actor,encode(extensions.digest(token,'sha256'),'hex'),expires)
  on conflict(actor_id) do update set token_hash=excluded.token_hash,expires_at=excluded.expires_at;
  return jsonb_build_object('teacher_token',token,'expires_at',expires);
 elsif action='teacher_lock' then
  token:=payload->>'teacher_token';
  if token is not null and token ~ '^[0-9a-f]{64}$' then
   delete from chaos_private.teacher_sessions where actor_id=actor and token_hash=encode(extensions.digest(token,'sha256'),'hex');
  end if;
  return jsonb_build_object('locked',true);
 elsif action='create' then
  token:=payload->>'teacher_token';
  if token is null or token !~ '^[0-9a-f]{64}$' then raise exception 'Teacher password required'; end if;
  select exists(select 1 from chaos_private.teacher_sessions s cross join chaos_private.teacher_config c where s.actor_id=actor and s.token_hash=encode(extensions.digest(token,'sha256'),'hex') and s.expires_at>clock_timestamp() and s.expires_at-interval '1 hour'>=c.changed_at) into valid;
  if not valid then raise exception 'Teacher access expired'; end if;
  return chaos_private.lobby_action(actor,action,payload-'teacher_token');
 elsif action in ('join','state') then
  return chaos_private.lobby_action(actor,action,payload);
 else raise exception 'Unknown action';
 end if;
end $$;
revoke all on function chaos_private.teacher_lobby(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function chaos_private.teacher_lobby(uuid,text,jsonb) to service_role;

-- Transitional dispatcher: legacy hosting stays available until the new frontend is published.
create or replace function public.chaos_lobby(actor uuid,action text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select case when action in ('teacher_unlock','teacher_lock') or (action='create' and payload ? 'teacher_token') then chaos_private.teacher_lobby(actor,action,payload) else chaos_private.lobby_action(actor,action,payload) end $$;
revoke all on function public.chaos_lobby(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.chaos_lobby(uuid,text,jsonb) to service_role;
