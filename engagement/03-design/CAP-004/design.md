---
capability: CAP-004
# Must match capabilities.yaml. To change the tier, change it there; that
# reopens Roadmap Approved, because it changes what the client signed.
risk_tier: 3
risk_tier_confirmed_by:        # a Meritus person, e.g. P-002

controls:
  human_checkpoint: "No person reviews a lead before it is added; that is what makes this tier 3. Bill sees every addition straight afterwards: the brief in Slack says the lead was added and links to it, and he removes any lead he disagrees with. Before the capability goes live, Bill and Nancy review the rule that decides which submissions are added."
  rollback: "Switch the Creatio connection back to simulated in Netlify's settings, or untick Active on the solution's sign-in in Creatio, which stops it at once. Briefs keep arriving in Slack either way. Every lead the solution added is marked as added by it, so they can be listed in Creatio and removed by a person."
  second_reviewer: P-003
  ai_limits: "The AI decides one thing: the kind of the submission. Only the kind 'new service or capability' leads to an addition; 'unclear', 'how-to question' and 'sales pitch' never do. What is written to Creatio is copied from the form as the person typed it, plus the kind and whether the company is known; the AI writes no free text into Creatio. The solution can add a lead and look up leads it added. It cannot change or delete any Creatio record, and its sign-in has no permission to."
  audit_log: "For every submission the solution records: the time, the kind, whether it was added to Creatio, the reason if it was not, and the Creatio record it created. The record is kept with the submission in private storage in Meritus's Netlify account for 12 months. Creatio itself records which sign-in created each lead and when."
  security_review: "Bill (P-002) and Nancy (P-003) review security before Ready to Prove and again before go-live: that the Creatio sign-in can add and read leads and nothing else, that its secret is only in Netlify's settings, and exactly which fields are sent."

systems:
  - name: Creatio
    access: read-write
---

# Design: CAP-004 Add valid leads to Creatio

## Process change

- Bill stops adding website leads to Creatio by hand. When a brief for a
  new service or capability arrives in Slack, the lead is already in
  Creatio, and the brief says so with a link to it.
- Bill reads the brief as he does today. If he disagrees that it is a lead,
  he deletes it in Creatio himself. The solution never deletes.
- If a submission was not added (it is a how-to question, unclear, or a
  sales pitch), the brief says "Not added to Creatio" and why. Bill can
  still add it by hand, as today.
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
| Name | Contact name |
| Company | Account name |
| Email | Email |
| Phone | Mobile phone |
| Country | Country, where Creatio has a matching entry; otherwise left empty and written in the notes |
| Request | Notes, as typed |
| (set by the solution) | Notes begin "Added by Meritus Lead Brief from the website form", with the date, the kind and whether the company is known |

The exact field names are read from Meritus's own Creatio during the build,
once the sign-in exists, because Creatio installations differ. If a field
above does not exist in Meritus's Creatio, its content goes in the notes.

The company research from CAP-002 is not written to Creatio. It stays in
the Slack brief.

## Technology

- **Where it runs:** in the same service as CAP-001, in Meritus's Netlify
  account. It is one more step after the brief is written.
- **Which submissions are added:** only those sorted as "new service or
  capability", with a name and an email address, that are not test
  submissions. This applies to existing customers as well as new
  organisations. Everything else is not added.
- **Once only:** each submission is added once. Repeats that were combined
  into one brief become one lead. Before adding, the solution checks the
  leads it has added in the last 30 days for the same email address; if
  one exists, it does not add another and the brief links to the existing
  one.
- **Connection:** Creatio's standard data service (OData 4) at
  meritususacrm.creatio.com. The solution sends one request to add a lead.
- **Sign-in:** a server-to-server sign-in (OAuth 2.0 client credentials)
  that the Creatio administrator creates under "OAuth 2.0 integrated
  applications", with its own technical user. That user is given
  permission to add and read leads, and nothing else. No person's Creatio
  password is used.
- **Order:** the brief is sent to Slack first and never waits for Creatio.
  A fault in Creatio cannot delay or stop a brief.
- **Simulated mode:** the Creatio connection has a stand-in, like the
  mailbox and Slack. In simulated mode the test page shows the lead that
  would have been added, and nothing reaches Creatio.
- **Proving it for real:** Meritus has no test copy of Creatio that we
  know of. Before go-live, one clearly marked test lead is added to the
  real Creatio, Bill confirms it looks right, and Bill deletes it.
- **Accounts, all owned by Meritus:** Creatio, Netlify.

Open questions:

- Whether Meritus has a test copy of Creatio. If it has, acceptance runs
  against it before anything touches the real one.
- Whether leads added by the solution should carry a particular lead
  source or owner in Creatio. Proposed: owner Bill; source "Website" if
  that entry exists.
- Nancy reviews every change as second reviewer. She needs access to the
  repository, and her reviews are recorded on her own words.

## AI and automation

- **Where AI acts:** only in the sorting that CAP-001 already does. No new
  AI step is added. The kind it assigns now has a second effect: "new
  service or capability" causes a lead to be added to Creatio.
- **Who sees it first:** nobody; the lead is added without review. Bill
  sees it in the same brief, minutes later.
- **When the AI is unsure:** it says "unclear", and an unclear submission
  is never added.
- **When the AI service is unavailable:** the submission is delivered "not
  sorted" and is not added.
- **The automatic step itself is a fixed rule,** not AI: kind, name, email
  and not a test. The same submission always gets the same result.
- **What is sent to Creatio:** the fields in the mapping above. Nothing is
  sent to the AI service that is not already sent today.
- **What can go wrong, and what limits it:** a pitch or a nonsense
  submission sorted as a new service becomes a lead Bill has to delete. In
  the 16 acceptance scenarios for release 1 the sorting matched Bill's
  judgement every time; the monthly summary in CAP-003 will report how
  many added leads Bill removed.
