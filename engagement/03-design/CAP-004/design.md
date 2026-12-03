---
capability: CAP-004
# Must match capabilities.yaml. To change the tier, change it there; that
# reopens Roadmap Approved, because it changes what the client signed.
risk_tier: 3
risk_tier_confirmed_by: P-002   # "Tier 3 confirmed.", Bill Zarbock in the session, 2026-12-03

controls:
  human_checkpoint: "No person reviews a lead before it is added; that is what makes this tier 3. Bill sees every addition straight afterwards: the brief in Slack says the lead was added, says whether a contact and an account were found or newly added, and links to the lead; he removes any lead, contact or account he disagrees with. Before the capability goes live, Bill reviews the rule that decides which submissions are added."
  rollback: "Switch the Creatio connection back to simulated in Netlify's settings, or untick Active on the solution's sign-in in Creatio, which stops it at once. Briefs keep arriving in Slack either way. Every lead the solution added is marked as added by it, and Creatio shows the solution's sign-in as the creator of every lead, contact and account it added, so they can be listed in Creatio and removed by a person."
  second_reviewer:
  second_reviewer_waived: "I do not care about Nancy's approval before a customer lead is in Creatio. (Bill Zarbock, sponsor, in the session, December 3, 2026)"
  ai_limits: "The AI decides one thing: the kind of the submission. A submission of the kind 'sales pitch' is never added; every other kind is. What is written to Creatio is copied from the form as the person typed it, plus the kind and whether the company is known; the AI writes no free text into Creatio. Finding the contact and the account is a fixed rule, not AI: an exact match on the email address or the company name. The solution can add leads, contacts and accounts, and look up contacts and accounts. It cannot change or delete any Creatio record, and its sign-in has no permission to."
  audit_log: "For every submission the solution records: the time, the kind, whether it was added to Creatio, the reason if it was not, the Creatio lead it created, and whether the contact and the account were found, added or left empty. The record is kept with the submission in private storage in Meritus's Netlify account for 12 months. Creatio itself records which sign-in created each lead and when."
  security_review: "Bill (P-002) reviews security before Ready to Prove and again before go-live: that the Creatio sign-in can add leads, add and look up contacts and accounts, and nothing else; that it cannot edit or delete anything; that its secret is only in Netlify's settings, and exactly which fields are sent."

systems:
  - name: Creatio
    access: read-write
---

# Design: CAP-004 Add valid leads to Creatio

## Process change

- Bill stops adding website leads to Creatio by hand. Every submission
  that is not a sales pitch goes to Slack as a brief and to Creatio as a
  lead in the same step. The brief says the lead was added and links to it.
- The lead's Contact and Account are filled in. If Creatio already has
  the person or the company, the lead is linked to them. If not, the
  solution adds a new contact and a new account, so Bill no longer creates
  them by hand when he qualifies the lead.
- This includes how-to questions and unclear submissions, so some records
  in Creatio will not be real leads, and some new contacts and accounts
  will belong to people Meritus never does business with. If Bill does
  not want one kept, he deletes it in Creatio himself. The solution never
  deletes.
- Sales pitches are held as today: no brief, no lead, one line in the daily
  summary. Bill can still add one by hand.
- If Creatio could not be reached, the brief says so. The solution keeps
  trying for 24 hours and tells Bill in Slack when the lead is added, or
  that he needs to add it by hand.

## Data

| Item | Where it lives | Handled as |
|---|---|---|
| The lead: name, company, email, phone, country, request | Creatio, as a lead record. Creatio is the system of record for leads. | Confidential; personal data |
| The contact (name, email, phone) and the account (company name), when Creatio does not already have them | Creatio, as a contact record and an account record | Confidential; personal data |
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
| (found or added by the solution) | Contact: a link to a contact record |
| (found or added by the solution) | Account: a link to an account record |

These field names were read from Meritus's own Creatio on December 3,
2026, and two marked test leads showed where each one appears.

How the Contact and the Account are chosen. This is a fixed rule:

| Creatio has | The solution |
|---|---|
| Exactly one contact with the form's email address | Links the lead to that contact, and to that contact's own account if it has one |
| No contact with that email address | Adds a contact with the name, email and phone, in the account below, and links the lead to it |
| More than one contact with that email address | Leaves Contact empty and says so in the brief. It does not guess. |
| Exactly one account with exactly the company name typed | Links the lead to that account |
| No account with that name | Adds an account with that name and links the lead to it |
| More than one account with that name | Leaves Account empty and says so in the brief |
| (the form has no email address, or no company) | Leaves that one empty |

The match is exact. "Acme" and "Acme Inc." are different names, so a
company typed differently from how Creatio holds it gets a second
account, which Bill merges or deletes. A new contact gets only what the
form gave. An existing contact or account is never changed.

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
  into one brief become one lead. Before adding, the solution checks the
  leads it has added in the last 30 days for the same email address; if
  one exists, it does not add another and the brief links to the existing
  one.
- **Connection:** Creatio's standard data service (OData 4) at
  meritususacrm.creatio.com. For each lead the solution looks up the
  contact and the account, adds whichever is missing, then adds the lead.
- **Sign-in:** a server-to-server sign-in (OAuth 2.0 client credentials)
  that the Creatio administrator creates under "OAuth 2.0 integrated
  applications", with its own technical user, in a role of its own. That role is
  given permission to add leads, and to add and read contacts and
  accounts, and nothing else. Reading is needed to find the existing
  contact or account; it means the sign-in is able to read any contact or
  account in Creatio, though the solution asks only for the identifier of
  the ones that match. It has no permission to edit or delete anything.
  No person's Creatio password is used.
- **Same step:** the brief goes to Slack and the lead goes to Creatio
  together. Neither waits for the other: a fault in Creatio cannot delay
  or stop a brief, and a fault in Slack cannot stop the lead being added.
- **Simulated mode:** the Creatio connection has a stand-in, like the
  mailbox and Slack. In simulated mode the test page shows the lead that
  would have been added, and nothing reaches Creatio.
- **Proving it for real:** Meritus has no test copy of Creatio that we
  know of. Before go-live, clearly marked test leads are added to the
  real Creatio, with a test contact and a test account. Bill confirms
  they look right and deletes them.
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
- **What is sent to Creatio:** the fields in the mapping above, and the
  email address and company name it looks up. Nothing is
  sent to the AI service that is not already sent today.
- **What can go wrong, and what limits it:** a pitch that is not
  recognised as one, or a nonsense submission, becomes a lead, and
  possibly a contact and an account, that Bill has to delete. A company
  name typed differently from Creatio's becomes a second account. In the 16 acceptance scenarios for release 1 the sorting
  matched Bill's judgement every time; the monthly summary in CAP-003 will report how
  many added leads Bill removed.
