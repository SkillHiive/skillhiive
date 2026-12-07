# Personal data breach response

A personal data breach is any event where personal data is accessed, changed, lost or
disclosed without authorisation. A stolen laptop with an open session, a
misconfigured bucket, a SQL dump pasted into the wrong channel, a compromised operator
account: all of them count. So does a tracker API key exposed by a browser flaw.

The clock starts when anyone at SkillHiive becomes aware, not when the investigation
ends.

## Deadlines

| Where | Who to tell | When |
| --- | --- | --- |
| India (DPDP) | The Data Protection Board, and each affected person | Without delay; the DPDP Rules prescribe 72 hours to the Board |
| EU / UK (GDPR) | The lead supervisory authority | 72 hours, unless unlikely to result in risk |
| EU / UK, high risk to people | The affected people themselves | Without undue delay |
| California (CCPA) | Affected residents, and the Attorney General if over 500 residents | Without unreasonable delay |

If facts are still missing at 72 hours, file what is known, mark it as an initial
notification, and update it. Late and incomplete beats silent.

## 1. First hour: contain

1. Write down the time you learned and what you saw. Start a document, keep it.
2. Stop the bleeding: revoke sessions, rotate the database password, the service role
   key, the SMTP credentials and any API keys that could have been read. Disable the
   affected route if that is safer than leaving it up.
3. Do not delete evidence. Take a copy of the logs before rotation loses them.
4. Tell one other person. No single-person incidents.

## 2. Assess

Answer, in writing, with what you actually know and what is a guess:

- What data, whose, how many people?
- Is it account data, content, coding time, API keys, or media?
- Is it still exposed, or was it a one-off?
- Could it identify someone, or let someone into another account?
- Is there a risk of harm: harassment, fraud, loss of work, a safety risk?

Risk, not volume, drives notification. One person's tracker key that could be used to
read their time is a notifiable incident; a log line with an IP address and no session
may not be. Record the reasoning either way.

## 3. Notify

**The Board (India).** Use the Board's form, describe the nature, extent and timing of
the breach, the likely consequences, the measures taken, and a contact. Attach the
facts, not conclusions you cannot support.

**Affected people.** Plain words, no jargon: what happened, what data, what we have
done, what they should do (change this password, watch for this message), who to
contact. Send it to the address on the account. Do not include other people's data,
and do not include the detail that would help someone exploit it.

**The supervisory authority** in Europe if affected people are there, with the same
facts. If the processor caused it, the processor tells the controller without undue
delay; as controller, we still file.

## 4. Fix the cause

The notification is not the fix. Find why it happened, change the thing that allowed
it, and check whether the same pattern exists elsewhere. If it was a process, write
the process. If it was a missing policy, add it here.

## 5. Afterwards

Within 30 days: a short written review with the timeline, the root cause, what
changed, and what would have caught it sooner. Keep it with this folder for seven
years. If the incident was not notifiable, keep the record anyway: the reasoning is
what proves the decision was reasonable.
