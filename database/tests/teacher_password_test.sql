-- Synthetic test only; no live credentials.
begin;
insert into auth.users(id) values ('20000000-0000-0000-0000-000000000001'),('20000000-0000-0000-0000-000000000002');
insert into chaos_private.teacher_config(singleton,password_hash) values(true,extensions.crypt('example-test-input',extensions.gen_salt('bf',4)));
set local role service_role;
do $$
declare h uuid:='20000000-0000-0000-0000-000000000001'; student uuid:='20000000-0000-0000-0000-000000000002'; s jsonb; cap text; room jsonb;
begin
 begin perform public.chaos_lobby(student,'create','{}');raise exception 'Unexpected success';exception when others then if sqlerrm<>'Teacher password required' then raise;end if;end;
 begin perform public.chaos_lobby(student,'teacher_unlock',jsonb_build_object('password','incorrect-example'));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Incorrect teacher password' then raise;end if;end;
 s:=public.chaos_lobby(h,'teacher_unlock',jsonb_build_object('password','example-test-input'));cap:=s->>'teacher_token';
 assert length(cap)=64;
 begin perform public.chaos_lobby(student,'create',jsonb_build_object('teacher_token',cap));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Teacher access expired' then raise;end if;end;
 room:=public.chaos_lobby(h,'create',jsonb_build_object('teacher_token',cap));
 assert (room->>'is_host')::boolean;
 s:=public.chaos_lobby(student,'join',jsonb_build_object('pin',room->>'pin','nickname','Test Student'));
 assert not (s->>'is_host')::boolean;
 perform public.chaos_lobby(h,'teacher_lock',jsonb_build_object('teacher_token',cap));
 begin perform public.chaos_lobby(h,'create',jsonb_build_object('teacher_token',cap));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Teacher access expired' then raise;end if;end;
 s:=public.chaos_lobby(h,'teacher_unlock',jsonb_build_object('password','example-test-input'));cap:=s->>'teacher_token';
 update chaos_private.teacher_sessions set expires_at=clock_timestamp()-interval '1 second' where actor_id=h;
 begin perform public.chaos_lobby(h,'create',jsonb_build_object('teacher_token',cap));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Teacher access expired' then raise;end if;end;
 assert not has_function_privilege('authenticated','public.chaos_lobby(uuid,text,jsonb)','execute');
 raise notice 'Teacher password checks passed';
end $$;
rollback;
