---
capability: CAP-004
# Must match capabilities.yaml. To change the tier, change it there; that
# reopens Roadmap Approved, because it changes what the client signed.
risk_tier: 3
risk_tier_confirmed_by: P-002   # "Tier 3 confirmed.", Bill Zarbock in the session, 2026-12-03

controls:
  human_checkpoint: "No person reviews a lead before it is added; that is what makes this tier 3. Bill sees every addition straight afterwards: the brief in Slack says the lead was added and links to it, and he removes any lead he disagrees with. Before the capability goes live, Bill reviews the rule that decides which submissions are added."
  rollback: "Switch the Creatio connection back to simulated in Netlify's settings, or untick Active on the solution's sign-in in Creatio, which stops it at once. Briefs keep arriving in Slack either way. Every lead the solution added is marked as added by it, so they can be listed in Creatio and removed by a person."
  second_reviewer:
  second_reviewer_waived: "I do not care about Nancy's approval before a customer lead is in Creatio. (Bill Zarbock, sponsor, in the session, December 3, 2026)"
  ai_limits: "The AI decides one thing: the kind of the submission. A submission of the kind 'sales pitch' is never added; every other kind is. What is written to Creatio is copied from the form as the person typed it, plus the kind and whether the company is known; the AI writes no free text into Creatio. The solution can add a lead, and nothing else: its sign-in has permission to create leads and no permission to read, change or delete any Creatio record. It keeps its own note of the leads it added, outside Creatio."
  audit_log: "For every submission the solution records: the time, the kind, whether it was added to Creatio, the reason if it was not, and the Creatio record it created. The record is kept with the submission in private storage in Meritus's Netlify account for 12 months. Creatio itself records which sign-in created each lead and when."
  security_review: "Bill (P-002) reviews security before Ready to Prove and again before go-live: that the Creatio sign-in can add leads and nothing else, that its secret is only in Netlify's settings, and exactly which fields are sent."

systems:
  - name: Creatio
    access: read-write
---

# Design: CAP-004 Add valid leads to Creatio

## Process change

- Bill stops adding website leads to Creatio by hand. Every submission
  that is not a sales pitch goes to Slack as a brief and to Creatio as a
  lead in the same step. The brief says the lead was added and links to it.
- This includes how-to questions and unclear submissions, so some records
  in Creatio will not be real leads. If Bill does not want one kept, he
  deletes it in Creatio himself. The solution never deletes.
- Sales pitches are held as today: no brief, no lead, one line in the daily
  summary. Bill can still add one by hand.
- If Creatio could not be reached, the brief says so. The solution keeps
  trying for 24 hours and tells Bill in Slack when the lead is added, or
  that he needs to add it by hand.

## Data

| Item | Where it lives | Handled as |
|---|---|---|
| The lead: name, company, email, phone, country, request | Creatio, as a lead record. Creatio is the system of record for leads. | Confidential; personal data |
| The mark "added by Meritus Lead Brief", the kind, and whether the company is known | On the lead record in Creatio | Internal |
| The record of what was added or not added, and why | With the submission, in private storage in Meritus's Netlify account | Confidential |
| The sign-in the solution uses for Creatio | Netlify's settings. Never in the repository. | Restricted |

Mapping from the form to the Creatio lead:

| Form field | Creatio lead field |
|---|---|
| Name | Lead name, and Contact name |
| Company | Account name |
| Email | Email |
| Phone | Mobile phone |
| Country | Country Name, and in the comments |
| Request | Comments, as typed |
| (set by the solution) | Comments begin "Added by Meritus Lead Brief from the website form", with the date, the kind and whether the company is known |

These field names were read from Meritus's own Creatio on December 3,
2026, and marked test leads showed where each one appears.

The Contact and Account boxes on the lead's page, which link the lead to
a contact record and an account record, are left empty. A person fills
them when the lead is qualified, as today. Filling them automatically was
tried on December 4, 2026: to find an existing contact, the sign-in would
need a new rule in Creatio letting it read every contact and account, and
Bill decided not to add such rules to the production system. Without the
rule the solution would add a duplicate contact for every existing
customer, so it adds none. Creatio sets the lead type, stage and sales
channel itself. The lead's owner is the solution's sign-in; source and
registration method are empty.

The company research from CAP-002 is not written to Creatio. It stays in
the Slack brief.

## Technology

- **Where it runs:** in the same service as CAP-001, in Meritus's Netlify
  account. It is one more step after the brief is written.
- **Which submissions are added:** every submission that gets a brief:
  new service or capability, how-to question, unclear, and "not sorted"
  when the AI service is unavailable. It must have a name or an email
  address and must not be a test submission. This applies to existing
  customers as well as new organisations. Sales pitches are not added.
- **Once only:** each submission is added once. Repeats that were combined
  into one brief become one lead. Before adding, the solution checks its
  own note of the leads it has added in the last 30 days for the same
  email address; if one exists, it does not add another and the brief
  says so. It does not look inside Creatio, so it does not know about
  leads or contacts that people or other processes added there.
- **Connection:** Creatio's standard data service (OData 4) at
  meritususacrm.creatio.com. The solution sends one request to add a lead.
- **Sign-in:** a server-to-server sign-in (OAuth 2.0 client credentials)
  that the Creatio administrator creates under "OAuth 2.0 integrated
  applications", with its own technical user, in a role of its own. That role is
  given permission to create leads, and nothing else: it cannot read,
  edit or delete leads, and has no access to contacts or accounts. No
  person's Creatio password is used.
- **Same step:** the brief goes to Slack and the lead goes to Creatio
  together. Neither waits for the other: a fault in Creatio cannot delay
  or stop a brief, and a fault in Slack cannot stop the lead being added.
- **Simulated mode:** the Creatio connection has a stand-in, like the
  mailbox and Slack. In simulated mode the test page shows the lead that
  would have been added, and nothing reaches Creatio.
- **Proving it for real:** Meritus has no test copy of Creatio that we
  know of. Before go-live, clearly marked test leads are added to the
  real Creatio, Bill confirms they look right, and Bill deletes them.
- **Accounts, all owned by Meritus:** Creatio, Netlify.

Open questions:

- Whether Meritus has a test copy of Creatio. If it has, acceptance runs
  against it before anything touches the real one.
- Whether leads added by the solution should carry a particular lead
  source or owner in Creatio. Proposed: owner Bill; source "Website" if
  that entry exists.
- A second Meritus reviewer of every change is required at this risk
  level. Bill, as sponsor, waived it for this internal trial on December
  3, 2026. Each change is reviewed by Bill alone.

## AI and automation

- **Where AI acts:** only in the sorting that CAP-001 already does. No new
  AI step is added. The kind it assigns now has a second effect: anything
  that is not sorted as a sales pitch is added to Creatio.
- **Who sees it first:** nobody; the lead is added without review. Bill
  sees it in the same brief, minutes later.
- **When the AI is unsure:** it says "unclear", and the submission is
  added with that kind in its notes.
- **When the AI service is unavailable:** the submission is delivered "not
  sorted" and is added, marked "not sorted". A sales pitch arriving at
  that moment would be added.
- **The automatic step itself is a fixed rule,** not AI: not a sales
  pitch, has a name or an email, and not a test. The same submission always gets the same result.
- **What is sent to Creatio:** the fields in the mapping above. Nothing is
  sent to the AI service that is not already sent today.
- **What can go wrong, and what limits it:** a pitch that is not
  recognised as one, or a nonsense submission, becomes a lead Bill has to
  delete. In the 16 acceptance scenarios for release 1 the sorting
  matched Bill's judgement every time; the monthly summary in CAP-003 will report how
  many added leads Bill removed.
