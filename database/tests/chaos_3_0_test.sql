-- Synthetic integration test; all writes are rolled back.
begin;
insert into auth.users(id) values ('30000000-0000-0000-0000-000000000001'),('30000000-0000-0000-0000-000000000002'),('30000000-0000-0000-0000-000000000003'),('30000000-0000-0000-0000-000000000004');
set local role service_role;
do $$
declare h uuid:='30000000-0000-0000-0000-000000000001'; p1 uuid:='30000000-0000-0000-0000-000000000002'; p2 uuid:='30000000-0000-0000-0000-000000000003'; p3 uuid:='30000000-0000-0000-0000-000000000004'; r jsonb; s jsonb; ctx jsonb; pin text; victim uuid; rd uuid; cat uuid;
begin
 r:=public.chaos_lobby(h,'create','{"duration":60,"rounds":1}');ctx:=jsonb_build_object('room_id',r->>'room_id');pin:=r->>'pin';
 assert (r->>'can_remove_players')::boolean;
 perform public.chaos_lobby(p1,'join',jsonb_build_object('pin',pin,'nickname','Duck Player','avatar','duck'));
 perform public.chaos_lobby(p2,'join',jsonb_build_object('pin',pin,'nickname','Ghost Player','avatar','ghost'));
 perform public.chaos_lobby(p3,'join',jsonb_build_object('pin',pin,'nickname','Cactus Player','avatar','cactus'));
 r:=public.chaos_lobby(h,'state',ctx);assert jsonb_array_length(r->'players')=3;
 assert (select count(*) from jsonb_array_elements(r->'players') a where a->>'avatar' in ('duck','ghost','cactus'))=3;
 select (a->>'id')::uuid into victim from jsonb_array_elements(r->'players') a where a->>'nickname'='Cactus Player';
 begin perform public.chaos_lobby(p1,'remove_player',ctx||jsonb_build_object('player_id',victim));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Cannot remove player' then raise;end if;end;
 r:=public.chaos_lobby(h,'remove_player',ctx||jsonb_build_object('player_id',victim));assert jsonb_array_length(r->'players')=2;
 begin perform public.chaos_lobby(p3,'join',jsonb_build_object('pin',pin,'nickname','New nickname'));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Removed from this room' then raise;end if;end;
 s:=public.chaos_game(h,'show_start',ctx||'{"categories":["An animal"]}');assert (s->>'response_total')::int=2 and (s->>'response_count')::int=0;
 rd:=(s->'round'->>'id')::uuid;cat:=(s->'categories'->0->>'id')::uuid;
 update chaos_private.rounds set letter='P' where id=rd;
 perform public.chaos_game(p1,'answer',ctx||jsonb_build_object('category_id',cat,'answer','Penguin'));
 s:=public.chaos_game(h,'state',ctx);assert (s->>'response_count')::int=1 and jsonb_array_length(s->'answers')=0;
 s:=public.chaos_game(p2,'state',ctx);assert not (s ? 'response_count') and jsonb_array_length(s->'answers')=0;
 s:=public.chaos_game(h,'display',ctx);assert not (s ? 'response_count') and jsonb_array_length(s->'answers')=0;
 begin perform public.chaos_game(p1,'close_question',ctx||jsonb_build_object('round_id',rd));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Cannot review' then raise;end if;end;
 begin perform public.chaos_game(h,'close_question',ctx||jsonb_build_object('round_id','30000000-0000-0000-0000-000000000004'));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Cannot review' then raise;end if;end;
 s:=public.chaos_game(h,'close_question',ctx||jsonb_build_object('round_id',rd));assert s->>'phase'='review' and jsonb_array_length(s->'answers')=1;
 begin perform public.chaos_game(p2,'answer',ctx||jsonb_build_object('category_id',cat,'answer','Pig'));raise exception 'Unexpected success';exception when others then if sqlerrm<>'Round closed' then raise;end if;end;
 assert not has_table_privilege('authenticated','chaos_private.room_removed_players','select');
 raise notice '3.0: new avatars, host-only removal, same-room rejoin prevention, private counts and early cutoff passed';
end $$;
rollback;
