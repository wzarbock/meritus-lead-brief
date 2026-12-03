# Current-state map

The steps and their owners are in process-trace.yaml.

## Systems and data

- **Website (meritususa.com):** WordPress with the Avada theme, maintained by
  Meritus. Two Avada forms: the contact form (name, company, email, phone,
  country, request) and a form on the AI page (first name, last name,
  company, email, area of interest, description).
- **Microsoft 365 mailbox:** receives each contact-form submission as an
  email with the subject "Contact Form Lead from Meritus USA". Owned by
  Meritus.
- **Bill's personal mailbox:** receives a copy of each submission.
- **Slack:** where Bill wants to receive leads. Not connected to the website
  today.

- **Creatio:** Meritus's customer relationship system, where leads are
  meant to be recorded. Bill adds website leads to it by hand. Not connected
  to the website, the mailbox or Slack. Added December 3, 2026.

## Pain points

- S-01: neither form has protection against automated senders. 38 of the 49
  separate submissions since June 2024 were sales pitches.
- S-01: 11 submissions arrived as two or three emails within a minute.
- S-01: fields arrive blank or wrong. Two submissions had no request at all;
  several had a phone number where the country and the request should be.
- S-03: nothing alerts Bill; the email waits until he looks.
- S-04 and S-05: sorting and company research are done by hand.
- S-06: nothing records whether or when a reply was sent.

- S-07: a lead reaches Creatio only when Bill keys it in.

## Evidence

- website-lead-emails-2024-06_2026-11.csv: all 62 contact-form emails in
  Bill's Microsoft 365 mailbox from June 2024 to November 25, 2026, with the
  kind proposed for each. The kind was judged from the first lines of each
  email; three were opened in full.
- customers-from-sent-mail.yaml: companies Bill has written to, sorted into
  customers, prospects, suppliers and unclear.
- The website's contact and AI pages, read on November 25, 2026.
- Bill's answers in conversation, November 25 and 27, 2026.

## Reconciliation

Bill said that existing customers produce leads and that most submissions
need a response. The mailbox does not show this for the website form: of 49
separate submissions, 38 were pitches and one was a genuine-looking enquiry.
The only submission from a customer was Bill's own test. Bill has since said
that customer questions arrive by direct email, which explains the
difference. That route is recorded as PRB-003 and is out of scope here.
