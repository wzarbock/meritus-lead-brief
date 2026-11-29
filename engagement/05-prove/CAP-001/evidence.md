# Evidence: CAP-001 Sort each submission and deliver a brief

Prepared by Meritus to support the business's acceptance testing. The
acceptance results themselves are in results.yaml and are the client's.

## Automated tests

Run on November 29, 2026 with `npm test` in the `solution` folder: 39 tests,
39 passed. 27 of them cover CAP-001; the rest cover CAP-002. They can be re-run at any time; the output is not stored.

The tests cover acceptance scenarios AC-001 to AC-006 and AC-008, with a
stand-in for the AI model that returns a fixed answer. They show that the
solution does the right thing with each kind the AI can return. They do not
show that the AI returns the right kind; only the business's own testing on
the test page can show that. AC-007, where Bill writes his own submissions,
has no automated test for the same reason.

## Where it was tested

The business tests on the test page at meritus-lead-brief.netlify.app. The
site is in Bill's personal Netlify team for this trial, by his decision on
November 29, 2026. It must move to a team owned by Meritus before Launch.
The address is public and has no password; the Free plan did not accept one.

Both connected systems are simulated there:

- **Meritus Outlook mailbox:** simulated. Sample submissions and a blank form
  on the test page stand in for lead emails. The business did not test with
  real lead emails. Reading lead emails was built after the business's testing,
  when Bill decided on November 29, 2026 that leads should be picked up from
  the mailbox and not sent by the website form. Automated tests cover it
  with made-up emails in the real layout.
- **Slack:** simulated. Each brief is shown on the test page. Nothing has
  been posted to Slack by the solution.

Acceptance here proves that the capability sorts and briefs correctly. It
does not prove either connection. Both must be checked against the real
systems before the release goes live.

## Connections checked for real

These checks were made on November 29, 2026, with the solution still in
simulated mode. They prove each connection, not live running.

- **Slack:** the Meritus Lead Brief app posted a marked test message, and
  Bill confirmed that it arrived in the app's conversation with him.
- **Meritus Outlook mailbox:** the solution signed in to Microsoft 365 and
  asked for emails with the lead subject from the last seven days. Seven
  came back; all seven were from the website's address and all seven could
  be read. The check stored nothing and changed nothing.
- **Permission:** Microsoft's own test showed the app in scope for Bill's
  mailbox and out of scope for a colleague's.

## Known limitations

- The sign-in the solution uses for the mailbox expires on May 28, 2027.
  From that date it will stop picking up leads until a new secret is created
  in Microsoft 365 and put in Netlify. Nothing warns of this today.

- Netlify's private storage and background job have run for real, on
  November 29, 2026: two sample submissions went through the deployed test
  page. The call to the AI service and the post to Slack have not been run.
- Without an AI service key on the preview site, every submission arrives
  marked "not sorted", and only AC-005, AC-006 and AC-008 can be judged.
- Repeats are combined only when the request text is the same. Past repeats
  in the mailbox sometimes differ between copies, for example with the
  company filled in on one and blank on the other; those would arrive as
  separate items.
- A brief arrives two to three minutes after the form is submitted, because
  a new submission waits 90 seconds for repeats.
- The layout of the brief is assembled by the solution; the AI supplies the
  kind, a summary and a reason. This departs from the design and is recorded
  on change CH-003.
- The samples on the test page are invented people and companies. The real
  list of known companies is not loaded until Launch.
