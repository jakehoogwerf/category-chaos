-- Students may host freely, but custom prompts require a valid teacher capability.
create table if not exists chaos_private.approved_categories(label text primary key);
alter table chaos_private.approved_categories enable row level security;
revoke all on chaos_private.approved_categories from public,anon,authenticated;
grant select on chaos_private.approved_categories to service_role;
insert into chaos_private.approved_categories(label) values
('An animal'),
('A food'),
('A country'),
('A colour'),
('A sport'),
('A fruit'),
('A job'),
('A vehicle'),
('A name'),
('A thing in a house'),
('A vegetable'),
('A piece of clothing'),
('A drink'),
('A toy'),
('A thing in a shop'),
('A thing in a garden'),
('A thing you can carry'),
('Something in a classroom'),
('A book character'),
('A verb'),
('A place'),
('A school subject'),
('A thing in a pencil case'),
('A thing in a lunchbox'),
('A playground activity'),
('Something you can read'),
('A breakfast food'),
('A dessert'),
('A pizza topping'),
('A sandwich filling'),
('A food you can crunch'),
('A food you can cook'),
('A food at a picnic'),
('A pet'),
('A farm animal'),
('A sea creature'),
('A bird'),
('An insect'),
('An animal with four legs'),
('An animal with a tail'),
('An animal that moves fast'),
('An animal that makes a noise'),
('A thing at the beach'),
('A thing in a park'),
('A place to explore'),
('A thing to take camping'),
('A thing you can climb'),
('An outdoor activity'),
('Something you see in the sky'),
('A type of weather'),
('A thing you can find on the ground'),
('A playground game'),
('A piece of sports equipment'),
('A thing you can throw'),
('A thing you can catch'),
('A movement or action'),
('A thing at a sports carnival'),
('A game you can play indoors'),
('A thing you wear for sport'),
('A place to exercise'),
('A silly name for a pet'),
('A funny sound'),
('Something that would look funny wearing sunglasses'),
('A ridiculous pizza topping'),
('Something a dinosaur should not try to eat'),
('A funny name for a robot'),
('A thing that would be funny if it could talk'),
('A silly dance move'),
('Something you would not put in a sandwich'),
('A funny thing to find in a backpack'),
('A thing you might accidentally sit on'),
('A thing you would not want in your cereal'),
('A silly reason to miss the school bus'),
('Something a penguin might slip on'),
('A thing that would be tricky to carry on a bicycle'),
('A funny thing to see in a library'),
('A strange thing to find in a shoe'),
('Something a robot might get wrong'),
('A ridiculous thing to pack for a picnic'),
('A thing you would not want to drop in a puddle'),
('A job for a penguin'),
('Something a giraffe might wear'),
('A food a dragon might order'),
('A thing a monkey might borrow'),
('A name for a dancing dinosaur'),
('A hobby for a crocodile'),
('A thing a cat might put in a suitcase'),
('A thing a kangaroo could carry'),
('A thing a bear might buy at a shop'),
('A funny thing an octopus could juggle'),
('A subject at a monster school'),
('A thing a robot teacher might bring'),
('A silly school mascot'),
('A funny name for a school club'),
('A thing a dinosaur could use as a pencil'),
('A strange thing to find in the library'),
('A funny school lunch'),
('A thing to bring to a unicorn school'),
('A silly prize for winning a race'),
('A funny name for a classroom pet'),
('A superpower'),
('Something spooky but not dangerous'),
('A name for a superhero'),
('Something in space'),
('A fictional creature'),
('A magical object'),
('A thing a wizard might collect'),
('A secret hideout'),
('A thing you could invent'),
('A place in an imaginary world'),
('A superhero name'),
('A superhero gadget'),
('A superhero costume item'),
('A vehicle for a superhero'),
('A place for a secret base'),
('A thing a superhero could rescue'),
('A name for a superhero team'),
('A thing that could be a superhero weakness'),
('A helpful action'),
('A thing to take to space'),
('A name for an imaginary planet'),
('A name for an alien pet'),
('A food for an astronaut'),
('A job on a spaceship'),
('A thing an alien might collect'),
('A colour for a rocket'),
('A thing you might see through a telescope'),
('A name for a spaceship'),
('A magical creature'),
('A name for a friendly monster'),
('A place in a fairy tale'),
('A thing in a treasure chest'),
('A thing a wizard might wear'),
('A food for a giant'),
('A name for a magic spell'),
('A thing in an enchanted forest'),
('A name for a dragon'),
('A thing a robot could do'),
('A material for a new invention'),
('A name for a robot'),
('A thing you could build'),
('A thing that uses electricity'),
('A tool'),
('A thing with wheels'),
('A thing a flying machine could carry'),
('A useful gadget'),
('A thing an inventor might need'),
('An adjective'),
('A noun'),
('A word for an emotion'),
('A word for a movement'),
('A word describing a person kindly'),
('A word describing a place'),
('A word describing a sound'),
('A word with two syllables'),
('A word with four or more letters'),
('A living thing'),
('A material'),
('A solid object'),
('A liquid'),
('A source of light'),
('A thing that produces sound'),
('A part of a plant'),
('A thing that moves'),
('A tool a scientist might use'),
('A thing that can float'),
('An Australian animal'),
('A place in Australia'),
('A thing at an Australian beach'),
('A thing to take on a bushwalk'),
('A food eaten in Australia'),
('An Australian bird'),
('A thing you might see in the bush'),
('A thing at a picnic'),
('A type of Australian landscape'),
('A city or town'),
('A natural landmark'),
('A thing to pack for a trip'),
('A language'),
('A type of transport'),
('A food from around the world'),
('A geographical feature'),
('A place to visit'),
('A thing on a map'),
('A musical instrument'),
('An art material'),
('A thing you could draw'),
('A place for a story'),
('A sound effect'),
('A dance move'),
('A thing on a stage'),
('A title for an imaginary book'),
('A thing that can be reused'),
('A thing in a forest'),
('A thing in an ocean'),
('A plant'),
('A natural material'),
('A thing you might recycle'),
('A way to care for a garden'),
('A source of energy'),
('A thing you can find outdoors')
on conflict do nothing;
create or replace function chaos_private.teacher_authorized(actor uuid, token text) returns boolean language sql security invoker set search_path='' as $$
 select coalesce(token ~ '^[0-9a-f]{64}$' and exists(select 1 from chaos_private.teacher_sessions s cross join chaos_private.teacher_config c where s.actor_id=actor and s.token_hash=encode(extensions.digest(token,'sha256'),'hex') and s.expires_at>clock_timestamp() and s.expires_at-interval '1 hour'>=c.changed_at),false)
$$;
revoke all on function chaos_private.teacher_authorized(uuid,text) from public,anon,authenticated;
grant execute on function chaos_private.teacher_authorized(uuid,text) to service_role;
create or replace function public.chaos_lobby(actor uuid,action text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select case when action in ('teacher_unlock','teacher_lock') then chaos_private.teacher_lobby(actor,action,payload) else chaos_private.lobby_action(actor,action,payload-'teacher_token') end $$;
revoke all on function public.chaos_lobby(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.chaos_lobby(uuid,text,jsonb) to service_role;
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
 if action in ('start','show_start') then
  if not host then raise exception 'Cannot start'; end if;
  if jsonb_typeof(payload->'categories') is distinct from 'array' then raise exception 'Invalid categories'; end if;
  if exists(select 1 from jsonb_array_elements_text(payload->'categories') x(label) where not exists(select 1 from chaos_private.approved_categories c where c.label=trim(x.label))) and not chaos_private.teacher_authorized(actor,payload->>'teacher_token') then raise exception 'Teacher password required for custom categories'; end if;
 end if;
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
