# Gap analysis

What is not compliant yet. Severities are about legal exposure, not engineering
effort: **P0** blocks publishing the legal pages or would fail an audit or a
regulator's first letter; **P1** should be fixed within a quarter; **P2** is
hygiene, or applies only when the product grows into it.

Current state, in one line: the product collects very little, has no analytics, no
advertising, no recording and no sale of data, which is the hard part most companies
get wrong. What is missing is the paperwork that proves it, and two operational
processes (erasure and breach) that only exist as prose.

| # | Severity | Gap | Law |
| --- | --- | --- | --- |
| P0-1 | P0 | Operator entity, address, courts and officer names are `UNSET` | DPDP s.5, GDPR Art. 13(1)(a) |
| P0-2 | P0 | `privacy@` and `grievance@` mailboxes are not confirmed to exist | DPDP s.13, IT Rules 2021 r.3(1)(d) |
| P0-3 | P0 | Tracker API keys stored in plain text and readable by the account holder in the browser | DPDP s.8(5), GDPR Art. 32 |
| P0-4 | P0 | No erasure path except an email, with no runbook owner or deadline | DPDP s.12, GDPR Art. 17 |
| P0-5 | P0 | Vercel DPA not accepted and no processor register kept | GDPR Art. 28(3), 30 |
| P0-6 | P0 | Age limit is a declaration only; no plan if a child is found | DPDP s.9 |
| P0-7 | P0 | No breach detection, no on-call, no notification template | DPDP s.8(6), GDPR Art. 33 |
| P0-8 | P0 | Room recording could be switched on in the media server without anyone noticing | Terms 6, Privacy 2 |
| P1-1 | P1 | No automated retention; logs and abandoned accounts accumulate | DPDP s.8(7), GDPR Art. 5(1)(e) |
| P1-2 | P1 | Security contact and disclosure policy not published | Good practice, EU CRA direction |
| P1-3 | P1 | Backups: encryption and restore not evidenced | DPDP s.8(5), GDPR Art. 32(1)(c) |
| P1-4 | P1 | No app store privacy labels or Data Safety form | Apple 5.1.1, Google Play |
| P1-5 | P1 | No DPIA for Cue's work telemetry | GDPR Art. 35 |
| P1-6 | P1 | Transfer mechanism not documented as a signed instrument | GDPR Art. 46 |
| P2-1 | P2 | EU/UK representative not appointed | GDPR Art. 27, UK GDPR Art. 27 |
| P2-2 | P2 | No annual review of the subprocessor list and the policy version | GDPR Art. 28(2) |
| P2-3 | P2 | No independent security test | GDPR Art. 32, DPDP s.8(5) |

## P0-1. The operator is not named

The pages print `UNSET: ...` wherever only the owner can supply a fact. That is
deliberate. A privacy notice without a controller's identity and address is not a
valid notice, and an "agreement" with nobody is hard to enforce.

**Fix:** fill in `operator`, `address`, `courts`, `grievanceOfficer` and `dpo` in
`apps/web/src/lib/legal.ts`. **Done when:** no `UNSET` remains in the built site.

## P0-2. The contact addresses

**Fix:** create `privacy@skillhiive.com` and `grievance@skillhiive.com`, route them to
a mailbox someone reads daily, and keep a log of every message received with the date
answered. **Done when:** a test message to each address is answered.

The IT Rules require a Grievance Officer's name and contact to be published, a
complaint acknowledged within 24 hours and disposed of within 15 days. The Privacy
page states those times; they must be achievable.

## P0-3. Tracker API keys

`public.time_tracker_connections.api_key` holds a WakaTime or Hackatime key in plain
text, and the row is readable by its owner under the policy
`time_tracker_connections owner all`. So any script running in that person's browser
session can read the key, and so can anyone who gets a session token. The key also
sits in every database backup.

**Fix, smallest first:**
1. Stop selecting the column in the client. Confirm no `select("*")` reaches it, and
   expose a view without `api_key` for the app.
2. Encrypt the column at rest with `pgcrypto` or Supabase Vault, decrypting only
   inside the sync function.
3. Revoke `select` on the column from `authenticated` and keep a policy that returns
   the row without it.

**Done when:** `select api_key from time_tracker_connections` fails as
`authenticated`, and the sync function still imports time.

## P0-4. Erasure

The Privacy page says "ask us and we delete it". That is lawful. What does not exist
is the process: who receives the email, what they run, and by when. `dsar-runbook.md`
is that process. **Fix:** name an owner, run one real request end to end in staging,
and record the date. A self-service button is a P2 nicety, not the legal minimum.

## P0-5. Processors

**Fix:** accept Vercel's DPA in the account that owns the deployment and download the
signed copy. Keep it with this folder. The processor register is
`data-inventory.md` plus `/subprocessors`; the GDPR calls it a record of processing,
and this pair satisfies it. **Done when:** the Vercel DPA receipt is on file and the
SMTP provider behind Supabase is named on the subprocessors page.

## P0-6. Children

The product is 18+. The signup form now requires an unchecked box saying so, which is
a declaration, not verification. That is the normal standard, and DPDP s.9 does not
require age verification for a service that excludes children. What is missing is
what happens on a report.

**Fix:** add to the runbook: on a credible report that an account belongs to someone
under 18, suspend it the same day, delete the data within 7 days, and reply to the
reporter. Do not ask the child for identity documents.

## P0-7. Breach

`breach-response.md` is the plan. What does not exist is detection: no alert on a
spike in failed logins, a database export, or a service worker change. **Fix:** turn
on the host's and the database's alerting to an address that reaches a phone, and
keep a paper copy of the notification template. **Done when:** an alert from each
system has been received by a human and the template has been read once.

## P0-8. Recording

The terms and the policy both promise rooms are not recorded, and the configuration
backs it up: `livekitSDK/docker-compose.yml` runs two services, `livekit` and
`coturn`, and has no Egress container. Egress is the only thing that can record or
stream a room, and it has to be deployed and then asked to record, so there is nothing
to switch off and nothing that records by itself.

**Fix:** keep it that way. Adding Egress to that compose file is a change to a public
promise, not a feature, so it needs a policy change and a version bump first. Re-check
after any media server upgrade.

## P1-1. Retention

`retention.md` sets the periods. Nothing enforces them. **Fix:** a scheduled job that
deletes expired logs, never-activated accounts after 90 days, and abandoned devices;
until then, a quarterly manual pass with a written record of what was deleted.

Log rotation is the concrete gap. Docker's default json-file driver is unbounded, and
LiveKit runs at `info` with JSON to stdout while coturn runs with `-v`, so room events
and connection detail accumulate on disk indefinitely unless the host caps them. Set
`max-size` and `max-file` (or the host's logrotate) to match the 30 days the policy
promises, and record the setting here.

## P1-2. Security contact

**Fix:** publish `/.well-known/security.txt` with a contact and an expiry, and a
sentence on `/subprocessors` inviting reports. Cheap, and it is what a researcher
looks for before they publish.

## P1-3 and P1-4. Backups and the stores

Take a restore test, record the result, and confirm backups are encrypted and expire.
For the mobile apps, the App Store privacy answers and the Play Data Safety form must
match `data-inventory.md`. Apple also needs the privacy policy URL reachable inside
the app, and the app's privacy manifest should declare no tracking.

## P1-5. DPIA for Cue

Cue reports how someone spends their working time across projects. It is opt-in,
visible to its owner, and not used to evaluate them, which keeps the risk low, but it
is monitoring of work, so it deserves a two-page assessment: what is collected, why,
what could go wrong, and what stops it. **Fix:** write it in this folder as
`dpia-cue.md` before Cue leaves beta.

## P2. When the product grows

EU/UK representative once there are real users there; an annual review that the
subprocessor list, the retention schedule and the policy version still match the code;
and an independent security test before any paid plan.
