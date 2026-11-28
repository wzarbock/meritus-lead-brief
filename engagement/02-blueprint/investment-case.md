---
# No Meritus fee: this is Meritus's own work. The budget is a ceiling on what
# is paid to others in the first year.
budget: 300
currency: USD
---

# Investment case

## Costs

No fee. Meritus is its own client, and the work is done by Meritus people
with AI agents. The estimates are in effort only:

- REL-1, leads sorted and briefed in Slack: about 5.5 days.
- REL-2, corrections and the monthly summary: about 2.5 days.

Each release is approved to start separately.

## Paid to others

All recurring; nothing one-off. These are estimates, not quotes. A firm
figure will be possible after the first month of running.

- **Hosting (Netlify):** expected to fit the free plan at about three
  submissions a month. $0 to $20 a month.
- **AI service (Anthropic):** charged by use. At about three submissions a
  month, expected to be a few dollars a month at most.
- **Slack:** no added cost on the plan Meritus already has.

The budget of $300 is a ceiling for the first year, not an expected spend.

## Expected value

The case is thin in money terms and rests on one thing: not missing a
genuine enquiry.

- **Leads briefed within 15 minutes (0% to 95%):** a genuine enquiry is seen
  the same hour, where today it waits until Bill next reads his email. One
  enquiry that becomes an engagement is worth far more than the cost above.
  Only one genuine-looking enquiry arrived in the last 12 months, so this
  may not pay back in any given year.
- **Pitches reaching Bill one at a time (3.2 a month to 0):** saves a few
  minutes a month. Small.
- **Triage agreement (to 90%)** and **time to first reply (to 4 working
  hours):** no money value can be calculated, because neither is recorded
  today.

The larger value is to Meritus as a business: this is the first engagement
run under its own process, and the result can be shown to prospects.

## Alternatives considered

- **Do nothing:** no cost, but leads stay mixed with pitches and none of the
  measures move.
- **Routine and settings only:** turning on the form's spam protection and an
  email alert cuts the noise, but does not sort what remains or tell a
  customer from a stranger. The spam protection is being turned on alongside
  this work as a settings change.
- **Ready-made product:** an automation service could post each submission
  to Slack, but with weak sorting, no check against Meritus's own list of
  companies, and a monthly fee.
- **Build (chosen):** the only option that addresses all four measures.

## Assumptions and risks

- Submissions are read from the Meritus mailbox, as Bill chose. This needs
  the Microsoft 365 administrator to grant the solution permission to read
  that one mailbox. Without it nothing can go live.
- The solution checks the mailbox every few minutes, so a brief arrives a
  few minutes after the email, not instantly.
- Meritus opens a Netlify account and an Anthropic API account, and creates
  a Slack message link (incoming webhook) for Bill's direct messages.
- With a simple message link, Bill corrects a kind or marks a lead as
  replied by following a link in the brief to a small confirmation page,
  not by pressing a button inside Slack.
- The list of known companies and the record of submissions are kept in
  private storage in Meritus's Netlify account, not on GitHub.
- The list of known companies covers April to November 2026 only and has
  not been checked line by line.
- Volumes stay near three submissions a month. Turning on spam protection
  should lower them.
- Anthropic's commercial terms apply to the AI service used by the running
  solution. This has not been confirmed for the account Meritus will open.
