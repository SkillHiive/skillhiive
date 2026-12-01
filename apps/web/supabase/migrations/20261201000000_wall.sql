-- The Wall: finished work, for builders of any craft.
--
-- Until now a profile proved one thing, hours spent coding, which serves only one
-- profession and sits close to the vanity metrics the brief rules out. The Wall
-- proves something anyone can show: what you finished, over what span, through how
-- many revisions, and where it lives now. Hours stop being the headline and become
-- texture inside a piece.
--
--   1. pieces: one finished thing. It may belong to a project, or stand alone for
--      work made before the project existed. Its craft is its own, so one person
--      can finish an essay, a logo and a release and have them sit side by side.
--   2. Provenance is derived, never typed. A number someone can enter by hand is a
--      timesheet, and timesheets rot. What we cannot derive we leave at zero and
--      the interface shows nothing rather than a guess.
--   3. A piece is published by its own act. Putting a piece on the Wall tells
--      nobody anything about its project, which stays private unless its owner
--      says otherwise (G3). The two switches never move together.
--   4. profile_layout: the order of the sections and crafts on a profile, and what
--      is shown at all, belongs to the person whose profile it is.
--
-- Additive: nothing existing changes, and a profile with no pieces simply has no
-- Wall.

-- ---------------------------------------------------------------------------
-- 1. Pieces
-- ---------------------------------------------------------------------------
create table if not exists public.pieces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- A piece outlives its project, and some pieces never had one, so the project
  -- going away leaves the piece standing.
  project_id uuid references public.today_projects (id) on delete set null,
  craft text not null default 'code'
    check (craft in ('code', 'writing', 'design', 'audio', 'video', 'other')),
  title text not null check (length(btrim(title)) between 1 and 160),
  -- What kind of thing it is, in the field's own word: essay, release, track.
  kind text check (kind is null or length(btrim(kind)) between 1 and 40),
  -- Where it lives now. Optional on purpose: a piece without a link is shown
  -- exactly like one with it, minus the link. Nothing is marked unverified.
  url text check (url is null or url ~ '^https?://'),
  finished_at timestamptz not null default now(),
  -- Frozen when the piece was finished, because it is a fact about the piece and
  -- not a live reading of the project.
  started_on date,
  days integer not null default 0 check (days >= 0),
  revisions integer not null default 0 check (revisions >= 0),
  seconds bigint not null default 0 check (seconds >= 0),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.pieces is
  'One finished thing on someone''s Wall. Published by its own act: a public piece says nothing about its project.';
comment on column public.pieces.days is
  'Days with recorded work on the project before it was finished. Derived, never entered.';
comment on column public.pieces.revisions is
  'Drafts, versions or explorations. Zero until the craft''s source can report them; the interface then shows nothing.';

create index if not exists idx_pieces_user on public.pieces (user_id, finished_at desc);
create index if not exists idx_pieces_project on public.pieces (project_id);

alter table public.pieces enable row level security;

drop policy if exists "pieces read" on public.pieces;
create policy "pieces read" on public.pieces
  for select using (is_public or (select auth.uid()) = user_id);

drop policy if exists "pieces owner all" on public.pieces;
create policy "pieces owner all" on public.pieces
  for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 2. The shape of a profile belongs to its owner
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists profile_layout jsonb not null default '{}'::jsonb;

comment on column public.profiles.profile_layout is
  'Section order, section visibility and craft order, chosen by the owner. Empty means the defaults.';

-- ---------------------------------------------------------------------------
-- 3. Finishing something
-- ---------------------------------------------------------------------------
-- Everything measurable is read from the project the work was done in. The caller
-- passes what only a person knows: what it is, what to call it, and where it went.
create or replace function public.finish_piece(
  p_title text,
  p_craft text default 'code',
  p_kind text default null,
  p_url text default null,
  p_project_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_days integer := 0;
  v_seconds bigint := 0;
  v_started date;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if p_project_id is not null then
    if not exists (
      select 1 from public.today_projects tp
      where tp.id = p_project_id and tp.user_id = v_uid
    ) then
      raise exception 'not_found';
    end if;

    -- A day counts when work was actually recorded on it, so an empty day in the
    -- middle of a stretch does not inflate the span into something it was not.
    select count(*)::integer,
           coalesce(sum((d->>'seconds')::bigint), 0),
           min((d->>'date')::date)
      into v_days, v_seconds, v_started
    from public.project_coding_time pct,
         lateral jsonb_array_elements(pct.daily_breakdown) d
    where pct.project_id = p_project_id
      and (d->>'seconds')::bigint > 0;
  end if;

  insert into public.pieces (
    user_id, project_id, craft, title, kind, url,
    started_on, days, seconds
  )
  values (
    v_uid, p_project_id, coalesce(p_craft, 'code'), btrim(p_title),
    nullif(btrim(coalesce(p_kind, '')), ''), nullif(btrim(coalesce(p_url, '')), ''),
    v_started, coalesce(v_days, 0), coalesce(v_seconds, 0)
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.update_piece(
  p_piece_id uuid,
  p_title text default null,
  p_kind text default null,
  p_url text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  update public.pieces
  set title = coalesce(nullif(btrim(coalesce(p_title, '')), ''), title),
      kind = case when p_kind is null then kind else nullif(btrim(p_kind), '') end,
      url = case when p_url is null then url else nullif(btrim(p_url), '') end
  where id = p_piece_id and user_id = v_uid;
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

-- Putting a piece on the Wall is its own act. It deliberately does not touch the
-- project's visibility: someone can show the thing they made without opening up
-- everything they were working on around it.
create or replace function public.set_piece_visibility(p_piece_id uuid, p_is_public boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  update public.pieces set is_public = p_is_public
  where id = p_piece_id and user_id = v_uid;
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

create or replace function public.delete_piece(p_piece_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  delete from public.pieces where id = p_piece_id and user_id = v_uid;
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Reading a Wall
-- ---------------------------------------------------------------------------
-- The owner sees everything, a visitor sees what was published. The project's
-- name only ever comes back when the project itself is public, so a public piece
-- made inside a private project leaks nothing about it.
create or replace function public.get_wall(p_user_id uuid)
returns table (
  id uuid,
  craft text,
  title text,
  kind text,
  url text,
  finished_at timestamptz,
  started_on date,
  days integer,
  revisions integer,
  seconds bigint,
  is_public boolean,
  project_id uuid,
  project_name text
)
language sql
security definer
set search_path = public
as $$
  select p.id, p.craft, p.title, p.kind, p.url, p.finished_at, p.started_on,
         p.days, p.revisions, p.seconds, p.is_public,
         p.project_id, tp.name
  from public.pieces p
  left join public.today_projects tp
    on tp.id = p.project_id and tp.is_public
  where p.user_id = p_user_id
    and (p.is_public or (select auth.uid()) = p.user_id)
  order by p.finished_at desc;
$$;

-- ---------------------------------------------------------------------------
-- 5. The profile's own shape
-- ---------------------------------------------------------------------------
create or replace function public.set_profile_layout(p_layout jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if jsonb_typeof(p_layout) <> 'object' then
    raise exception 'bad_layout';
  end if;
  update public.profiles set profile_layout = p_layout where id = v_uid;
end;
$$;

-- The visitor needs the owner's chosen order, so it travels with the profile.
-- The return type changes, so the function is dropped and created again and its
-- grants are restored below.
drop function if exists public.get_public_profile(text);
create function public.get_public_profile(p_username text)
returns table (
  id uuid,
  username text,
  displayname text,
  avatar text,
  banner text,
  bio text,
  profile_layout jsonb
)
language sql
security definer
set search_path = public
as $$
  select id, username, displayname, avatar, banner, bio, profile_layout
  from public.profiles
  where lower(username) = lower(p_username)
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- 6. Who may call what
-- ---------------------------------------------------------------------------
revoke all on function public.finish_piece(text, text, text, text, uuid) from public, anon;
grant execute on function public.finish_piece(text, text, text, text, uuid) to authenticated;

revoke all on function public.update_piece(uuid, text, text, text) from public, anon;
grant execute on function public.update_piece(uuid, text, text, text) to authenticated;

revoke all on function public.set_piece_visibility(uuid, boolean) from public, anon;
grant execute on function public.set_piece_visibility(uuid, boolean) to authenticated;

revoke all on function public.delete_piece(uuid) from public, anon;
grant execute on function public.delete_piece(uuid) to authenticated;

revoke all on function public.set_profile_layout(jsonb) from public, anon;
grant execute on function public.set_profile_layout(jsonb) to authenticated;

grant execute on function public.get_wall(uuid) to anon, authenticated;
grant execute on function public.get_public_profile(text) to anon, authenticated;
