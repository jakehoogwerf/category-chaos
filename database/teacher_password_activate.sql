-- Apply ONLY after teacher login UI is deployed and verified.
create or replace function public.chaos_lobby(actor uuid,action text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select chaos_private.teacher_lobby(actor,action,payload) $$;
revoke all on function public.chaos_lobby(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.chaos_lobby(uuid,text,jsonb) to service_role;