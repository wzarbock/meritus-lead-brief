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
- REL-2, corrections, the monthly summary, leads in Creatio and the
  question email: about 9.5 days. Of that, about 5 days is adding leads to
  Creatio; roughly 2 of those come from the highest risk level, which the
  automatic approach requires. About 2 days is the question email, added
  December 4, 2026.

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

- **Valid leads in Creatio within one working day (to 100%):** saves Bill
  keying each one in. The case is thin on volume: in the 12 months to
  November 2026 the website produced one genuine-looking enquiry and two
  unclear ones, so this is a handful of leads a year. The larger value is a
  working example of ProofPath feeding Creatio, which Meritus sells.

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
- **Build (chosen):** the only option that addresses all four measures set
  at the time: briefed within 15 minutes, pitches reaching Bill one at a
  time, agreement with the sorting, and time to first reply. The fifth
  measure, leads in Creatio within one working day, was added on December
  3, 2026 and is covered below.

For adding leads to Creatio, considered on December 3, 2026:

- **Keep adding them by hand:** no build, and minutes a year at this
  volume. Not chosen; Bill asked for it to be done by the solution.
- **Creatio's own web form feature:** Creatio can create a lead from every
  form submission. It needs code added to the website form, which Bill has
  ruled out, and it has no sorting, so about four in five records would be
  sales pitches.
- **Add on Bill's click:** a link in the brief, with Bill deciding each
  time. This would be risk level 2 and about 2 days less work. Offered and
  not chosen.
- **Add automatically (chosen):** by Bill's decision. On December 4, 2026
  Bill widened it from new-service requests to every submission that is
  not a sales pitch, sent to Slack and Creatio in the same step.

## Assumptions and risks

- Leads are read from the Meritus Outlook mailbox, as Bill decided on
  November 29, 2026. Nothing changes on the website. The Microsoft 365
  administrator must grant the solution permission to read that one mailbox;
  without it nothing can go live.
- Meritus opens a Netlify account, an Anthropic API account and a Slack app.
  Without these nothing can go live.
- The correction and "replied" buttons need a Slack app, not only a simple
  message link.
- Where the record of submissions is kept is not settled; it is a question
  for Design.
- The list of known companies covers April to November 2026 only and has
  not been checked line by line.
- Volumes stay near three submissions a month. Turning on spam protection
  should lower them.
- Anthropic's commercial terms apply to the AI service used by the running
  solution. This has not been confirmed for the account Meritus will open.
- Adding leads automatically is the highest risk level under the process.
  It needs a second Meritus reviewer on every change, a security review,
  written limits on the AI, a record of every lead added, and the sponsor's
  sign-off on those safeguards. On December 4, 2026 Bill, as sponsor,
  waived the second reviewer for this internal trial; the waiver is
  recorded in the design. The other safeguards stand.
- The question email is sent from Bill's personal Gmail account. Google
  must allow the solution to send from that account, and Bill must grant
  it. How that is done, and whether Google's terms allow it for a personal
  account, are questions for Design. Sending from the Meritus mailbox
  would avoid this and is the fallback.
- Meritus's Creatio can accept leads from outside through a sign-in made for
  the solution. Creatio's documentation says so; it has not been tried on
  Meritus's instance.
- What a lead must contain in Meritus's Creatio, and whether there is a test
  copy of Creatio to try it on, are not known. Both are questions for Design.
- No extra Creatio licence is needed for the solution's sign-in. Not
  confirmed.
- The January 15, 2027 date allows for the year-end break and for the extra
  safeguards. It depends on the Creatio sign-in being set up.
