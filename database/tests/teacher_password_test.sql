-- Test data only; all writes roll back.
begin;
insert into auth.users(id) values ('20000000-0000-0000-0000-000000000001'),('20000000-0000-0000-0000-000000000002');
insert into chaos_private.teacher_config(singleton,password_hash) values(true,extensions.crypt('example-test-input',extensions.gen_salt('bf',4))) on conflict(singleton) do update set password_hash=excluded.password_hash,changed_at=clock_timestamp();
set local role service_role;
do $$
declare h uuid:='20000000-0000-0000-0000-000000000001'; student uuid:='20000000-0000-0000-0000-000000000002'; s jsonb; cap text; room jsonb; ctx jsonb; tctx jsonb; custom jsonb:='{"categories":["A custom classroom prompt"]}';
begin
 assert (select count(*) from chaos_private.approved_categories)=201;
 room:=public.chaos_lobby(student,'create','{}');assert (room->>'is_host')::boolean;
 ctx:=jsonb_build_object('room_id',room->>'room_id');
 perform public.chaos_lobby(h,'join',jsonb_build_object('pin',room->>'pin','nickname','Test Teacher'));
 begin perform public.chaos_game(student,'show_start',ctx||custom);raise exception 'Unexpected success';exception when others then if sqlerrm<>'Teacher password required for custom categories' then raise;end if;end;
 begin perform public.chaos_game(student,'start',ctx||'{"categories":["An animal","A food","A custom classroom prompt"]}');raise exception 'Unexpected success';exception when others then if sqlerrm<>'Teacher password required for custom categories' then raise;end if;end;
 begin perform public.chaos_lobby(student,'teacher_unlock',jsonb_build_object('password','incorrect-example'));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Incorrect teacher password' then raise;end if;end;
 s:=public.chaos_lobby(h,'teacher_unlock',jsonb_build_object('password','example-test-input'));cap:=s->>'teacher_token';
 assert chaos_private.teacher_authorized(h,cap) and not chaos_private.teacher_authorized(student,cap);
 begin perform public.chaos_game(student,'show_start',ctx||custom||jsonb_build_object('teacher_token',cap));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Teacher password required for custom categories' then raise;end if;end;
 s:=public.chaos_game(student,'show_start',ctx||'{"categories":["An animal"]}');assert s->>'phase'='playing';
 room:=public.chaos_lobby(h,'create','{}');tctx:=jsonb_build_object('room_id',room->>'room_id');
 perform public.chaos_lobby(student,'join',jsonb_build_object('pin',room->>'pin','nickname','Test Student'));
 s:=public.chaos_game(h,'show_start',tctx||custom||jsonb_build_object('teacher_token',cap));assert s->>'phase'='playing';
 perform public.chaos_lobby(h,'teacher_lock',jsonb_build_object('teacher_token',cap));
 assert not chaos_private.teacher_authorized(h,cap);
 s:=public.chaos_lobby(h,'teacher_unlock',jsonb_build_object('password','example-test-input'));cap:=s->>'teacher_token';
 update chaos_private.teacher_sessions set expires_at=clock_timestamp()-interval '1 second' where actor_id=h;
 assert not chaos_private.teacher_authorized(h,cap);
 assert not has_function_privilege('authenticated','public.chaos_lobby(uuid,text,jsonb)','execute');
 raise notice 'Student hosting, approved prompts, protected custom prompts, actor binding and expiry passed';
end $$;
rollback;
