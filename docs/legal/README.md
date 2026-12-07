# Legal and data protection

The documents users read are in the app, at `/terms`, `/privacy`, `/cookies`,
`/subprocessors` and `/dpa` (`apps/web/src/pages/Legal.tsx`). This folder is the
working record behind them: what we collect, where it is, why, for how long, and
what is still missing.

| File | What it is |
| --- | --- |
| `data-inventory.md` | Every category of personal data, field by field, with purpose, basis and retention |
| `gap-analysis.md` | What is not compliant yet, by severity, with the fix |
| `retention.md` | The retention schedule the policy refers to |
| `dsar-runbook.md` | How to answer an access, correction or erasure request |
| `breach-response.md` | What to do in the first 72 hours |

## Which law applies

The operator is in India, so the **Digital Personal Data Protection Act, 2023** is
the primary regime: consent notice, itemised purposes, withdrawal, grievance
redressal, breach intimation, and the under-18 rules in section 9. The platform is
open source and public, so it also has users in the EU, the UK and the US, which
brings the **GDPR** and **UK GDPR** (and their transfer rules) and the **CCPA/CPRA**
for California. The policy is written to satisfy all three at once rather than
having regional variants, and every claim in it is something the code actually does.

Two Indian regimes also apply to the way the product is run, not just to data:
the **IT Act, 2000** and the **IT Rules, 2021** (grievance officer, 24-hour
acknowledgement and 15-day disposal of complaints, monthly compliance report once
the user threshold is crossed). `gap-analysis.md` tracks them.

## Before these pages go live

The pages read their facts from `apps/web/src/lib/legal.ts`. Anything that starts
with `UNSET` is a fact only the owner can supply and is shown in the product on
purpose, so it cannot ship by accident.

1. Replace `operator` with the registered legal name of the entity that runs it.
2. Replace `address` with the registered address, including state and PIN.
3. Replace `courts` with the city whose courts are named in the terms.
4. Replace `grievanceOfficer` and `dpo` with real names, or "not appointed".
5. Create the `privacy@` and `grievance@` mailboxes on the domain. **Do not publish
   until they exist**: the policy is the only route users have to their rights.
6. Confirm the SMTP provider behind the Supabase instance and name it on
   `/subprocessors` if it is a third party.
7. Accept Vercel's data processing addendum in the account that runs the deployment,
   and keep the receipt.
8. Check that LiveKit has recording and egress disabled in the server config, so the
   "nothing is recorded" promise stays true.
9. Work through every P0 in `gap-analysis.md`.

## Keeping it true

A change to what the product collects is a change to three things in the same
commit: the schema, `data-inventory.md`, and the Privacy page. If the change is
material, bump `LEGAL_VERSION` and `LEGAL_UPDATED` in `legal.ts`, and tell people in
the product at least 30 days before it takes effect. The version is what makes "you
agreed to this" provable: acceptance is recorded at signup as
`terms_version` + `terms_accepted_at` in the account's metadata.

These pages are a careful draft, not legal advice. Have a lawyer in India read them
before they go live, and again if the product starts taking payments, adds
advertising, adds a team plan with an organisation as customer, or opens to users
under 18.

## Decisions

**2026-12-07: the minimum age stays 18.**

The question comes up because the audience is builders and many of them are students,
and because the brief still says 13. The reasons it stays at 18:

- In India, 16 is not a lower bar. A child is anyone under 18 (DPDP s.2(f)), so
  16, 17 and 13 all carry the same duties.
- From May 2027, those duties are verifiable parental consent before any processing
  (s.9(1) with Rule 10's check that the parent is an identifiable adult), no
  processing that harms a child's well-being (s.9(2)), and a categorical ban on
  tracking or behavioural monitoring, with no consent exception (s.9(3)).
- Cue is the blocker. Daily activity, per-source splits, commit counts and a
  heartbeat is behavioural monitoring by any reading, and it is the data the profile
  is built on.
- Rooms are the other blocker: live audio and video with adults.
- Breach of the children's duties carries up to INR 200 crore under the Schedule.

**If it ever opens to 16 and 17 year olds**, the agreed scope is everything except
Cue, tracker import and rooms: the feed, projects, the focus timer and the Wall. That
needs verifiable parental consent, a child-safety assessment, high-privacy defaults
and a runbook for reports of under-age accounts, and it should be revisited after the
children's rules have been in force long enough to see how the Board enforces them.

`docs/brief.md` still says 13 and should be updated to match this decision.
