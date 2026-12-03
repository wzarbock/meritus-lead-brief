---
problem: PRB-001
owners: [P-001]
---

# Problem statement

## Problem

People contact Meritus through the form on the website. Each submission
arrives as an email that looks like every other one, whether it comes from a
customer, a new prospect or someone selling to Meritus. Bill has to notice it,
read it, work out which kind it is, look up the company, recall whether
Meritus already knows them, and then decide how to reply. Genuine enquiries
are rare and sit among many sales pitches, so one can be missed or answered
late.

## Who it affects

Bill Zarbock, who reads and answers every submission. In the 12 months to
November 2026 the website sent 44 emails, which were 32 separate submissions:
28 sales pitches, 1 genuine-looking enquiry, 2 unclear and 1 test.

## When it is felt

Whenever a submission arrives: about three times a month. It matters most on
the rare occasion that one is genuine, because that is the one that must not
be missed.

## Cost today

- Reading and dismissing pitches: 38 pitch emails in 12 months
  (website-lead-emails-2024-06_2026-11.csv).
- Looking up each company by hand before replying. The time this takes is
  not recorded.
- The risk of a missed or slow reply to a genuine enquiry. How often this
  has happened is not known, because reply times are not recorded.

- Adding each worthwhile lead to Creatio by hand. How many are added, and
  how soon, has not been counted.

## What good looks like

Every submission is sorted as it arrives. One that needs a reply reaches Bill
in Slack within minutes as a short brief: who sent it, what they asked, what
kind of request it is, whether Meritus already knows the company, and what
the company does. Pitches do not interrupt him; he sees them as one line in a
summary and can check that nothing was misjudged.

A lead that appears valid is also in Creatio, as a lead, without Bill keying
it in.

When a submission is not a sales pitch and is a question, not a request
for a new service, an email is also sent. It is authored by Bill and sent
from Bill's Gmail to wzarbock@gmail.com, with a copy to
wzarbock@meritususa.com. Its subject is "Inbound Lead - Has a Question".
The Slack brief and the Creatio lead are unchanged for these submissions.

## Out of scope

- Questions and requests that customers send by direct email (PRB-003).
- Replying on Bill's behalf. Bill writes and sends every reply. The
  "Inbound Lead - Has a Question" email goes to Bill's own two addresses
  and never to the person who wrote in.
- Stopping automated senders at the form (PRB-002), which is a settings
  change made separately.

## Assumptions

- The kinds worth telling apart are: new service or capability, how-to
  question from a customer, sales pitch, and unclear.
- A company counts as "known" if Bill has exchanged email with it. The list
  of customers was derived from Bill's sent mail and has not been checked by
  him line by line.
- The second form, on the website's AI page, is not covered. No email from it
  was found, and where its submissions go is not known.
- Company research uses public web sources only, and covers the company, not
  the individual.
- Submissions are sent to an AI service to be sorted and researched. They
  contain the sender's name, email address and phone number.
- Bill is the sponsor, and his one signature approves each proof point. He
  is also the Meritus lead, so the Meritus checks and the approval are made
  by the same person.
- A "valid" lead for Creatio is any submission that is not a sales pitch:
  a new service or capability, a how-to question, or an unclear one. Every
  submission that gets a brief is added. Bill widened this on December 4,
  2026; on December 3 it was new service or capability only. Creatio will
  therefore hold some records that are not real leads.
- A "question" is a submission the solution sorts as a how-to question.
  New-service requests, unclear submissions and sales pitches do not
  produce the email. Added December 4, 2026.
- The email is sent from Bill's personal Gmail account, which is not a
  Meritus system. The solution will need permission to send from it.
- Valid leads are added to Creatio automatically, by Bill's decision of
  December 3, 2026, without Bill reviewing each one first. A sales pitch
  that is wrongly sorted as something else becomes a lead in Creatio until
  someone removes it.
