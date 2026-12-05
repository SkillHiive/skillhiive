-- SkillHive — every account gets a profile row
--
-- The web app used to create the row from the browser on the first sign-in after
-- email confirmation. That leaves a window where an account exists in auth.users
-- but is invisible everywhere profiles are read (the wall, the feed, /p/<username>),
-- and any failed client write left the account permanently profile-less.
--
-- This makes the database do it: an auth.users insert writes the profile from the
-- metadata the sign-up form sends (username, displayname). A username taken between
-- the form's pre-check and the insert falls back to a profile with no username yet,
-- which Settings can fill in later.
--
-- Check who is affected before running this (read-only):
--
--   select u.id, u.email, u.created_at, u.email_confirmed_at, u.last_sign_in_at,
--          u.raw_user_meta_data ->> 'username' as wanted_username,
--          u.raw_user_meta_data ->> 'displayname' as wanted_displayname
--   from auth.users u
--   left join public.profiles p on p.id = u.id
--   where p.id is null
--   order by u.created_at desc;
--
-- Everyone it lists has an account waiting for a profile, and section 2 below makes
-- it. Email addresses missing from the list have no account at all: nothing was
-- stored, so those people have to sign up again.

-- ---------------------------------------------------------------------------
-- 1. New accounts
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := nullif(lower(trim(new.raw_user_meta_data ->> 'username')), '');
  v_displayname text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'displayname'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Someone'
  );
begin
  begin
    insert into public.profiles (id, username, displayname)
    values (new.id, v_username, v_displayname);
  exception when unique_violation then
    -- The username was claimed in the meantime: the account still gets its profile.
    begin
      insert into public.profiles (id, displayname)
      values (new.id, v_displayname);
    exception when unique_violation then
      null;
    end;
  end;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Accounts made before the trigger, still without a profile
-- ---------------------------------------------------------------------------
-- With their username where it is free…
insert into public.profiles (id, username, displayname)
select
  u.id,
  nullif(lower(trim(u.raw_user_meta_data ->> 'username')), ''),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'displayname'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Someone'
  )
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict do nothing;

-- …and without one for anyone whose username is taken.
insert into public.profiles (id, displayname)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'displayname'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Someone'
  )
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict do nothing;
