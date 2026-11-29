# Lead brief

Picks up each lead email that the Meritus website sends to the Meritus
Outlook mailbox, sorts it, and delivers a brief to Bill in Slack. Clear sales pitches are held and listed once a day.

Capability CAP-001 of engagement ENG-2026-001. The design, the acceptance
scenarios and the task plan are in `../engagement/03-design/CAP-001`.

- `npm test` runs the automated tests. They need no accounts.
- `npm run dev` serves the test page at http://localhost:8888, in simulated
  mode. Without an AI key every submission arrives marked "not sorted".
- `SETUP.md` lists the steps only Meritus can take.

Both connections, the mailbox and Slack, are simulated unless `MAIL_MODE`
and `SLACK_MODE` are set to `live`.
