-- Default allies: every account starts allied with the platform's broadcast
-- accounts, so a post from one of them reaches every feed.
--
-- The feed is you and your allies, so broadcasting a post without changing who
-- may read posts means everyone is allied with the broadcasting accounts. An
-- alliance is still something a person can end, and removing it stops the
-- broadcasts reaching them, which is the point of allies being chosen rather
-- than assigned.
--
-- The accounts have to exist as profiles before this runs; anything missing is
-- skipped. Create them (sign up with the username), then run this file again.
-- It is safe to re-run, and re-running also restores the alliance for anyone
-- who removed it.

-- ---------------------------------------------------------------------------
-- 1. Who broadcasts
-- ---------------------------------------------------------------------------
-- One place to change the list. The ids keep this working if a broadcast
-- account is renamed; the usernames keep it working if one is ever recreated.
-- Add a third account here to give everyone another default ally.
create or replace function public.default_ally_ids()
returns table (id uuid)
language sql
stable
security definer
set search_path = public
as $$
  select p.id
  from public.profiles p
  where p.id in (
          '0897e7ec-a4b9-4a0d-a8b7-14fecbe5afc1',  -- skillhiive
          '300b3bd0-8da2-436e-9e90-11a40bb3a849'   -- thelinuxguy
        )
     or lower(p.username) in ('skillhiive', 'thelinuxguy');
$$;

comment on function public.default_ally_ids() is
  'Profiles every account is allied with: the platform account and the founder.';

revoke all on function public.default_ally_ids() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. New accounts
-- ---------------------------------------------------------------------------
-- The profile is written by handle_new_user() inside the auth.users insert, so
-- this runs in the sign-up transaction. It must never be able to reject the
-- sign-up: a missing broadcast account, or any surprise, warns and lets the
-- profile stand.
create or replace function public.add_default_allies()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_default uuid;
begin
  for v_default in
    select d.id from public.default_ally_ids() as d where d.id <> new.id
  loop
    if not exists (
      select 1 from public.allies a
      where (a.requester_id = new.id and a.receiver_id = v_default)
         or (a.requester_id = v_default and a.receiver_id = new.id)
    ) then
      insert into public.allies (requester_id, receiver_id, status)
      values (v_default, new.id, 'accepted');
    end if;
  end loop;
  return new;
exception when others then
  raise warning 'default allies skipped for %: %', new.id, sqlerrm;
  return new;
end;
$$;

revoke all on function public.add_default_allies() from public, anon, authenticated;

drop trigger if exists on_profile_created_default_allies on public.profiles;
create trigger on_profile_created_default_allies
after insert on public.profiles
for each row execute function public.add_default_allies();

-- ---------------------------------------------------------------------------
-- 3. Accounts that already exist
-- ---------------------------------------------------------------------------
-- One row per pair, whichever direction an existing alliance already holds.
insert into public.allies (requester_id, receiver_id, status)
select d.id, u.id, 'accepted'
from public.default_ally_ids() as d
join public.profiles u on u.id <> d.id
where not exists (
  select 1 from public.allies a
  where (a.requester_id = u.id and a.receiver_id = d.id)
     or (a.requester_id = d.id and a.receiver_id = u.id)
);

-- ---------------------------------------------------------------------------
-- 4. Check it
-- ---------------------------------------------------------------------------
-- One row per broadcast account that exists, all with missing = 0:
--
--   select p.username as broadcast_account,
--          (select count(*)
--           from public.profiles u
--           where u.id <> d.id
--             and not exists (
--               select 1 from public.allies a
--               where a.status = 'accepted'
--                 and ((a.requester_id = u.id and a.receiver_id = d.id)
--                   or (a.requester_id = d.id and a.receiver_id = u.id))
--             )) as missing
--   from public.default_ally_ids() as d
--   join public.profiles p on p.id = d.id
--   order by 1;
--
-- A broadcast account with no row at all has no profile yet: sign up with that
-- username, then run this file again.
