-- What the Wall has to be true about. Raises on the first thing that is not.
\set ON_ERROR_STOP on

-- Two people, one project with four recorded days, one of them empty.
insert into public.profiles (id, username, displayname)
values ('11111111-1111-1111-1111-111111111111', 'maker', 'The Maker'),
       ('22222222-2222-2222-2222-222222222222', 'visitor', 'A Visitor');

insert into public.today_projects (id, user_id, name, is_public)
values ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'A private project', false);

insert into public.project_coding_time (project_id, user_id, total_seconds, daily_breakdown)
values (
  '33333333-3333-3333-3333-333333333333',
  '11111111-1111-1111-1111-111111111111',
  9000,
  '[{"date":"2026-10-01","seconds":3600},
    {"date":"2026-10-02","seconds":0},
    {"date":"2026-10-09","seconds":1800},
    {"date":"2026-10-20","seconds":3600}]'::jsonb
);

-- ---------------------------------------------------------------------------
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare
  v_id uuid;
  r record;
begin
  v_id := public.finish_piece('The Long Quiet', 'writing', 'essay', 'https://example.com/quiet',
                              '33333333-3333-3333-3333-333333333333');
  select * into r from public.pieces where id = v_id;

  -- Provenance is derived from the days that actually had work on them.
  if r.days <> 3 then raise exception 'FAIL days: expected 3, got %', r.days; end if;
  if r.seconds <> 9000 then raise exception 'FAIL seconds: expected 9000, got %', r.seconds; end if;
  if r.started_on <> date '2026-10-01' then raise exception 'FAIL started_on: %', r.started_on; end if;
  -- Nothing is published by the act of finishing it.
  if r.is_public then raise exception 'FAIL: a new piece must start private'; end if;
  if r.craft <> 'writing' then raise exception 'FAIL craft: %', r.craft; end if;
  if r.revisions <> 0 then raise exception 'FAIL revisions: %', r.revisions; end if;
end $$;

-- A piece with no project is allowed, and carries no derived numbers.
do $$
declare v_id uuid; r record;
begin
  v_id := public.finish_piece('Older work', 'design', 'identity', null, null);
  select * into r from public.pieces where id = v_id;
  if r.days <> 0 or r.seconds <> 0 or r.started_on is not null then
    raise exception 'FAIL: a piece with no project must carry no derived numbers';
  end if;
end $$;

-- Publishing a piece says nothing about its project.
do $$
declare v_id uuid; v_project_public boolean;
begin
  select id into v_id from public.pieces where title = 'The Long Quiet';
  perform public.set_piece_visibility(v_id, true);
  select is_public into v_project_public from public.today_projects
  where id = '33333333-3333-3333-3333-333333333333';
  if v_project_public then
    raise exception 'FAIL: publishing a piece must not publish its project';
  end if;
  if not (select is_public from public.pieces where id = v_id) then
    raise exception 'FAIL: the piece was not published';
  end if;
end $$;

-- The owner sees both pieces.
do $$
declare v_count integer;
begin
  select count(*) into v_count from public.get_wall('11111111-1111-1111-1111-111111111111');
  if v_count <> 2 then raise exception 'FAIL: the owner should see 2 pieces, saw %', v_count; end if;
end $$;

-- ---------------------------------------------------------------------------
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

do $$
declare r record; v_count integer;
begin
  select count(*) into v_count from public.get_wall('11111111-1111-1111-1111-111111111111');
  if v_count <> 1 then raise exception 'FAIL: a visitor should see 1 piece, saw %', v_count; end if;

  select * into r from public.get_wall('11111111-1111-1111-1111-111111111111');
  -- The piece is public, the project it was made in is not, so its name stays home.
  if r.project_name is not null then
    raise exception 'FAIL: a private project''s name leaked through the Wall: %', r.project_name;
  end if;
  if r.title <> 'The Long Quiet' then raise exception 'FAIL title: %', r.title; end if;
  if r.days <> 3 then raise exception 'FAIL: a visitor should see the provenance'; end if;
end $$;

-- A visitor cannot change someone else's piece.
do $$
declare v_id uuid;
begin
  select id into v_id from public.pieces where title = 'The Long Quiet';
  begin
    perform public.set_piece_visibility(v_id, false);
    raise exception 'FAIL: a visitor changed a piece they do not own';
  exception when sqlstate 'P0001' then
    if sqlerrm <> 'not_found' then raise; end if;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Signed out: nothing can be written, and only public pieces come back.
set request.jwt.claim.sub = '';

do $$
begin
  begin
    perform public.finish_piece('Not mine', 'code', null, null, null);
    raise exception 'FAIL: finish_piece ran without a signed in user';
  exception when sqlstate 'P0001' then
    if sqlerrm <> 'not_authenticated' then raise; end if;
  end;
end $$;

do $$
declare v_count integer;
begin
  select count(*) into v_count from public.get_wall('11111111-1111-1111-1111-111111111111');
  if v_count <> 1 then raise exception 'FAIL: signed out should see 1 piece, saw %', v_count; end if;
end $$;

-- ---------------------------------------------------------------------------
-- The profile carries its own shape, and refuses nonsense.
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare r record;
begin
  perform public.set_profile_layout('{"sections":[{"key":"wall","on":true},{"key":"practice","on":false}]}'::jsonb);
  select * into r from public.get_public_profile('maker');
  if r.profile_layout -> 'sections' -> 1 ->> 'on' <> 'false' then
    raise exception 'FAIL: the layout did not come back with the profile: %', r.profile_layout;
  end if;
  if r.displayname <> 'The Maker' then raise exception 'FAIL displayname: %', r.displayname; end if;

  begin
    perform public.set_profile_layout('"not an object"'::jsonb);
    raise exception 'FAIL: a non object layout was accepted';
  exception when sqlstate 'P0001' then
    if sqlerrm <> 'bad_layout' then raise; end if;
  end;
end $$;

select 'checks ran' as result;
