# Retention schedule

The Privacy page summarises this; this is the version with the periods and the
mechanism. Nothing here is automated yet (gap P1-1), so until a job exists, a
quarterly pass is run by hand and the date, the tables touched and the row counts are
written down.

Principle: keep a thing while it does the job it was collected for, then delete it. No
"keep everything forever in case it is useful". DPDP s.8(7) and GDPR Art. 5(1)(e)
both say the same thing in different words.

| Data | Keep for | Then | Mechanism |
| --- | --- | --- | --- |
| Account and profile | Life of the account | Deleted on erasure | `auth.users` delete cascades to `profiles` and everything owned |
| Posts, replies, pieces, projects, sessions, notes | Until the person deletes them, or the account goes | Deleted | Owner delete, or cascade on account deletion |
| Allies | Until either side removes it, or the account goes | Deleted | Cascade |
| Tracker connection and imported time | Until disconnected; imported time until deleted | Deleted | Disconnect, then per-project delete |
| Cue device, projects and days | Until the device or project is removed | Deleted | `revoke_cue_device`, with the person's choice to keep or delete history |
| Pending Cue link codes | Minutes | Expired, then purged | Expiry check plus the quarterly purge |
| Abandoned signup (account never confirmed) | 90 days | Deleted | Quarterly manual pass |
| Room presence and session rows | Session life | Aggregated or deleted | Quarterly manual pass |
| Audio and video | Never stored | n/a | Recording disabled |
| Host request logs (IP, path) | 30 days | Deleted | Host retention setting |
| Database and auth logs | 30 days | Deleted | Instance log rotation |
| Backups | 30 days rolling | Overwritten | Backup rotation |
| Terms acceptance | Life of account + 6 years | Deleted | Kept in account metadata; export before deletion if a dispute is live |
| Grievance and DSAR correspondence | 3 years after resolution | Deleted | Mailbox archive |
| Breach records | 7 years | Deleted | This folder, access restricted |

## Legal holds

If a claim, a regulatory request or an investigation is live, the data it touches is
not deleted, even if its period has expired. Record the hold, its reason and its
owner, and delete at the end. Tell the person their data is held, if the law allows.

## Quarterly pass

```sql
-- Accounts that never confirmed their address (read first, delete second).
select id, email, created_at
from auth.users
where email_confirmed_at is null and created_at < now() - interval '90 days';
```

Then, for each id returned, run the deletion in `dsar-runbook.md`. Record the count.
