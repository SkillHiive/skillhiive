# Access, correction and erasure requests

One process for every request, whatever law the person names. They arrive at
`privacy@` or `grievance@`, and they are logged the day they arrive.

| Request | Deadline |
| --- | --- |
| Content complaint (IT Rules) | Acknowledge in 24 hours, resolve in 15 days |
| Data protection grievance (DPDP) | Acknowledge in 24 hours, resolve in 30 days |
| Access, correction, erasure (GDPR, UK) | One month, extendable by two for complex requests, with notice |
| Access, delete, correct (CCPA) | 45 days, extendable once by 45 with notice |

## 1. Verify identity before you touch anything

The request must come from the account's email address. If it does not, ask for
something only the account holder would know, or ask them to mail from the address on
the account. Do not ask for a password, an ID document or a selfie. Never send data to
a new address because someone asked nicely. If you cannot verify, say so, explain what
you need, and keep the ticket open.

An authorised agent (a lawyer, a parent for a deceased person's nomination) needs
written authority from the data principal. Record it.

## 2. Export

Run as `supabase_admin`, replacing the id. It returns the person's own rows and
nothing about anyone else.

```sql
\set uid '00000000-0000-0000-0000-000000000000'

select id, email, created_at, email_confirmed_at, last_sign_in_at,
       raw_user_meta_data ->> 'username'      as username,
       raw_user_meta_data ->> 'displayname'   as displayname,
       raw_user_meta_data ->> 'terms_version' as terms_version,
       raw_user_meta_data ->> 'terms_accepted_at' as terms_accepted_at
from auth.users where id = :'uid';

select * from public.profiles                where id = :'uid';
select * from public.posts                   where user_id = :'uid';
select * from public.comments                where user_id = :'uid';
select * from public.pieces                  where user_id = :'uid';
select * from public.today_projects          where user_id = :'uid';
select * from public.focus_sessions          where user_id = :'uid';
select * from public.session_notes           where user_id = :'uid';
select * from public.allies                  where requester_id = :'uid' or receiver_id = :'uid';
select * from public.cue_devices             where user_id = :'uid';
select * from public.cue_projects            where user_id = :'uid';
select * from public.cue_project_days        where user_id = :'uid';
select * from public.project_coding_time     where user_id = :'uid';
select * from public.user_coding_stats       where user_id = :'uid';
select user_id, provider, status, last_sync_at, created_at
  from public.time_tracker_connections       where user_id = :'uid';
select * from public.time_tracker_projects_raw where user_id = :'uid';
select * from public.time_tracker_project_mappings where user_id = :'uid';
```

Never include `time_tracker_connections.api_key` in an export. It is the person's key
for another service and re-sending it in a plain file makes the leak worse. Tell them
it is excluded on purpose and where to find it in WakaTime or Hackatime.

Drop the result into one JSON or CSV file per table, zip it, and send it as an
attachment to the verified address, or place a expiring link they can download. Do not
put personal data in a public link.

## 3. Correction

Profile fields the person can change themselves: point them at Settings and close the
ticket. For anything they cannot change, update it as `supabase_admin` and record the
old and new value in the ticket. If the person disputes a number the product derives
(coding time, a piece's span), correct it only if the source is wrong; otherwise
explain how it is calculated.

## 4. Erasure

Deleting the auth user is the whole job: `profiles` cascades to everything owned, and
the rest cascades or nulls out.

```sql
\set uid '00000000-0000-0000-0000-000000000000'
delete from auth.users where id = :'uid';
```

Then check nothing survived:

```sql
select 'profiles' t, count(*) from public.profiles where id = :'uid'
union all select 'posts', count(*) from public.posts where user_id = :'uid'
union all select 'comments', count(*) from public.comments where user_id = :'uid'
union all select 'pieces', count(*) from public.pieces where user_id = :'uid'
union all select 'projects', count(*) from public.today_projects where user_id = :'uid'
union all select 'cue_devices', count(*) from public.cue_devices where user_id = :'uid'
union all select 'coding_stats', count(*) from public.user_coding_stats where user_id = :'uid';
```

Every count must be zero. If a table has no cascade from `profiles`, add the cascade in
a migration rather than deleting rows by hand in future, and note it here.

Backups hold a copy until they rotate out, up to 30 days. Say so in the reply: a
backup copy that is never restored is not in use, and the policy says the same.

## 5. Withdrawal of consent

For coding time, the person can disconnect the source themselves. If they ask you to
do it, call `revoke_cue_device` for Cue or delete the tracker connection row, then
delete the imported time if that is what they asked for. Withdrawal does not delete the
account, and does not affect what was lawfully processed before it.

## 6. Refusing

You may refuse a request that is manifestly unfounded or excessive, or that would
expose someone else's data. Say which, in plain words, within the same deadline, and
tell them how to complain: `grievance@`, then the Data Protection Board of India, or
their supervisory authority in Europe. Record the refusal and the reason.

## 7. Log

For every request: date received, date verified, type, deadline, date answered, what
was done, who did it. Three years. This log is what you show if someone asks whether
the process works.
