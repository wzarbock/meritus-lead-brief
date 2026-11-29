---
release: REL-1
# The go / no-go decision is the client sponsor's. Record it before going live.
decision: go           # "Go for REL-1", Bill Zarbock in the session, 2026-11-29
decided_by: P-001
decided_on: 2026-11-29
# Filled in once the release is in use.
live_on: 2026-11-29     # Bill set both connections to live in Netlify; redeployed at about 4:45 PM ET on his instruction
operating_owner: P-001  # Bill Zarbock, named by him in the session, 2026-11-29
---

# Launch: REL-1 Leads sorted and briefed in Slack

## What is going live

Two capabilities, both accepted by Bill on November 29, 2026:

- **CAP-001:** each lead email from the website is picked up from Bill's
  Meritus mailbox, sorted, checked against the list of known companies, and
  delivered to Bill in Slack as a brief. Clear sales pitches are held and
  listed once a day.
- **CAP-002:** for a lead that needs a reply, the brief includes a short,
  sourced summary of the company.

Bill is the only user from the first day. The briefs arrive in Slack, in
the conversation with the app "Meritus Lead Brief".

Not in this release: correcting a brief's kind, marking a lead as replied,
and the monthly summary (CAP-003, in REL-2). Until REL-2 the four success
measures cannot be read from the solution.

## Cutover plan

Before the switch:

1. **Load the real list of known companies** into the solution's storage.
   Done on November 29, 2026 (check CK-004). Bill named one active customer.
   It is matched on its email domain, so anyone writing from that domain,
   in any company of that group, is reported as an existing customer. Every
   other company is reported as "not known" and researched.
2. **Set a monthly spend limit** on the AI service key, if not already set.
   Bill.
3. **Sponsor's go / no-go decision.** Bill, on the check results.

The switch:

4. In Netlify, set `MAIL_MODE` and `SLACK_MODE` to `live`. Bill makes this
   change himself: it is the act of switching the solution on.
5. Redeploy, so that the settings take effect.
6. From that moment the solution reads the mailbox every five minutes, so a
   lead reaches Slack within about seven minutes of its email arriving. It looks
   back 24 hours on its first run, so any lead email from the previous day
   is briefed at once. The test page stops working, by design.

After the switch:

7. **Smoke check (CK-005):** Bill sends one enquiry through the real contact
   form on the website and confirms the brief reaches Slack within 15
   minutes.
8. For the first two weeks Bill compares Slack with the lead emails in his
   inbox each day, and reports any lead that was missed or wrongly sorted.

What stops: nothing. The lead emails keep arriving in Bill's mailbox as
they do today. Bill reads leads in Slack and uses the emails as the
fallback.

## Rollback plan

Bill decides. Either of these withdraws the release within minutes:

- In Netlify, set `MAIL_MODE` back to `simulated` and redeploy. The
  solution stops reading the mailbox.
- In Microsoft 365, remove the app's role assignment. The solution can no
  longer sign in to the mailbox.

Nothing has to be restored afterwards: the solution never changes, moves
or deletes an email, and the lead emails were arriving all along. Research
alone can be switched off by setting `RESEARCH` to `off`.

## Training

Bill is the only user and tested every scenario himself on November 29,
2026, including what a brief looks like, what "not sorted" and "unclear"
mean, where the daily summary of held pitches appears, and that research
must be checked against its sources. No one else needs training for this
release. If Nancy Zarbock or anyone else is to receive briefs later, they
are shown the same things first.

## Hand-over

What Meritus owns and runs:

- **Netlify project "meritus-lead-brief".** It is in Bill's personal Netlify
  team for this trial, by his decision. It should move to a team owned by
  Meritus; until then access to it depends on Bill's personal login.
- **Slack app "Meritus Lead Brief"**, in the Meritus workspace.
- **Microsoft 365 app "Meritus Lead Brief"**, allowed to read Bill's mailbox
  only. Its secret expires on May 28, 2027 and must be replaced before then.
- **AI service key**, billed to the account Bill created.
- **The code**, in the repository wzarbock/meritus-lead-brief.

Routines:

- When Meritus gains or loses a customer, the list of known companies is
  updated.
- Before May 28, 2027, a new Microsoft 365 secret is created and put in
  Netlify.
- Each month, a look at the AI service's spend and at Netlify's usage page.
  The solution runs a small job every five minutes. By Netlify's
  documentation that uses about 14% of the Legacy Free plan's allowance of
  125,000 function runs a month, at no charge. Which plan the team is on has
  not been confirmed from the dashboard, and the same documentation lists
  background functions, which the solution uses, as not included on that
  plan although they have run without fault.

Known gaps at launch, accepted or not by the sponsor's decision:

- Nothing alerts anyone if the solution stops running or its sign-in
  expires. The lead emails are the only safeguard.
- The permission covers Bill's whole mailbox, although the solution asks
  only for emails with the lead subject.
- The test page's address is public and has no password. Once live, its
  test functions are switched off.
- Repeats are combined only when the request text is identical.
