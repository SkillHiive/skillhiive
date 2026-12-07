# Data inventory

Every category of personal data the platform holds. Migrations live in
`apps/web/supabase/migrations`; the Privacy page discloses each row of this table.
When a column is added that can identify a person or record what they did, it gets a
row here and a sentence in the policy.

"Basis" is the GDPR ground, with the DPDP position in brackets. The DPDP Act has no
contract ground, so the position there is consent for everything that is not a
security or legal obligation.

## 1. Account

| Data | Where | Purpose | Basis | Retention | Shared with | Disclosed at |
| --- | --- | --- | --- | --- | --- | --- |
| Email address, password hash, email verified time, last sign-in | `auth.users` | Account, login, confirmation and reset mail | Contract (DPDP: consent) | Life of account + 30 days in backups | SMTP provider, Vercel for requests | Privacy 2, 7 |
| Username, display name, avatar, banner, bio, profile layout | `public.profiles` | The profile others see | Contract | Life of account | Anyone who can view the profile | Privacy 2, 6 |
| Terms version and acceptance time | `auth.users.raw_user_meta_data` | Proof the person accepted the terms and the age limit | Legal obligation, contract | Life of account + 6 years | Nobody | Privacy 1, Terms 2 |

Note: the acceptance record needs no table of its own. It is written at signup by the
web and mobile clients and kept with the account by the auth service.

## 2. What people make

| Data | Where | Purpose | Basis | Retention | Shared with | Disclosed at |
| --- | --- | --- | --- | --- | --- | --- |
| Posts, captions, images | `public.posts` | The feed | Contract | Until deleted | Allies, per the post's audience | Privacy 2 |
| Replies | `public.comments` | Conversation on a post | Contract | Until deleted | Same audience as the post | Privacy 2 |
| Pieces on the Wall (title, kind, URL, craft, derived span) | `public.pieces` | Proving finished work | Contract | Until deleted | Public if `is_public` | Privacy 2, 6 |
| Projects (name, description, colour) | `public.today_projects` | Grouping focus sessions | Contract | Until deleted | Owner only unless `is_public` | Privacy 2, 6 |
| Focus sessions, task text, estimates, notes | `public.focus_sessions`, `public.session_notes` | The timer and the day's record | Contract | Until deleted | Owner only | Privacy 2 |
| Coding time totals, languages, daily breakdown | `public.project_coding_time`, `public.user_coding_stats` | The time behind the work | Consent (connected by the person) | Until disconnected or deleted | Owner, then public if switched | Privacy 1, 2 |
| Ally requests and the ally graph | `public.allies` | Who sees whose posts | Contract | Until removed by either side | The two people involved | Privacy 2 |

## 3. Coding time sources

| Data | Where | Purpose | Basis | Retention | Shared with | Disclosed at |
| --- | --- | --- | --- | --- | --- | --- |
| WakaTime or Hackatime API key | `public.time_tracker_connections.api_key` | Reading that person's time | Consent | Until disconnected | The sync function only | Privacy 2 |
| Tracker projects, languages, daily totals | `public.time_tracker_projects_raw` | Importing time | Consent | Until disconnected | Owner only | Privacy 2 |
| Project mappings | `public.time_tracker_project_mappings` | Matching a tracker project to a project here | Consent | Until disconnected | Owner only | Privacy 2 |

The API key column is stored in plain text and is readable by its owner through row
level security. That is a security gap, not a design choice. See P0-3 in
`gap-analysis.md`.

## 4. Cue, the desktop program

Full field list and the code that keeps the disclosure in step with the wire:
`apps/web/src/lib/cueSyncFields.ts`, `packages/contracts/src/api/cueSync.ts`.

| Data | Where | Purpose | Basis | Retention | Shared with | Disclosed at |
| --- | --- | --- | --- | --- | --- | --- |
| Device name, platform, Cue version | `public.cue_devices` | Showing which machines report | Consent | Until the device is removed | Owner only | Privacy 2 |
| One-way hash of the machine id | `public.cue_devices.machine_id` | Linking the same machine again without double counting | Consent | Until the device is removed | Owner only | Privacy 2 |
| Device public key | `public.cue_devices` | Verifying what the device sends | Consent | Until the device is removed | Owner only | Privacy 2 |
| Pending link codes | `public.cue_links` | Short-lived device link, device flow | Consent | Minutes, then expired | Nobody (no RLS policy) | Privacy 2 |
| Published project names, git remote host and path | `public.cue_projects` | Naming a project the person published | Consent | Until the project is removed | Owner, then public if published | Privacy 2 |
| Seconds per project per day, split by source, commit counts, languages | `public.cue_project_days` | The time record | Consent | Until the project is removed | Owner, then public if published | Privacy 2 |
| Time zone | `public.cue_project_days` / sync payload | Placing a day on the right date | Consent | As above | Owner only | Privacy 2 |

Time on projects that were not published is sent as one total under the project key
`private`, with no name. Commands, file names, paths and file contents are never sent
by the protocol and are rejected by the schema if a client tries.

## 5. Rooms

| Data | Where | Purpose | Basis | Retention | Shared with | Disclosed at |
| --- | --- | --- | --- | --- | --- | --- |
| Which room, when you joined, and a heartbeat every 30 seconds while connected | `public.room_participants` (`room_name`, `user_id`, `joined_at`, `last_seen`) | Showing who is in a room and keeping the room list alive; the row is deleted on leave | Contract | Session life; removed on leave, with a sweep for rows left behind by a closed tab | Other people in the room | Privacy 2, 6 |
| Audio and video | LiveKit server, in memory | Letting people see and hear each other | Contract | Not stored | Other people in the room | Privacy 2, Terms 6 |

Nothing is recorded. Recording and egress must stay disabled in the media server
configuration, and the terms forbid participants from recording each other.

Presence is per room only. There is no online status on a profile, in the feed or
anywhere else, and no history of presence is kept after the row is removed.

Three things leave a trace when someone uses a room: the `room_participants` row,
LiveKit's webhooks to `api.skillhiive.com` (room and participant events, with
identities), and the server logs above. None of it is media. Egress is not deployed,
so a room cannot be recorded even by accident.

## 6. Technical

| Data | Where | Purpose | Basis | Retention | Shared with | Disclosed at |
| --- | --- | --- | --- | --- | --- | --- |
| IP address, request path, timestamp, user agent | Vercel request logs | Serving the request, security, faults | Legitimate interests (DPDP: security obligation) | 30 days, or the host's log retention if shorter | Vercel | Privacy 2, 8 |
| Database and auth logs | Supabase instance | Security, faults | Legitimate interests | 30 days | Nobody | Privacy 2 |
| Room events and connection detail | LiveKit server and coturn, as `info` JSON to stdout and `-v` verbose logs | Security, faults, capacity | Legitimate interests | 30 days, once the host's rotation enforces it | Nobody | Privacy 2, 8 |
| Session token, theme, ambience, Today state, sync queue, focus timer | Browser local storage | Staying signed in, keeping the workspace | Contract | See `/cookies` | Nobody | Cookies |

## Not collected, and must stay that way

File contents, file names, shell commands, shell history, keystrokes, screen
captures, camera or microphone recordings, room recordings, location, contacts,
advertising identifiers, payment data (no payments are taken), and any data from
other sites or apps. No analytics, attribution or advertising SDK is present in the
web or mobile app. If one is ever added, it is a new purpose, a new consent, a new
subprocessor, and a banner.
