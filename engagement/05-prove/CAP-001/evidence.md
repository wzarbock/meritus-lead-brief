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
  on the test page stand in for lead emails. The solution has never read the
  real mailbox. Reading lead emails was built after the business's testing,
  when Bill decided on November 29, 2026 that leads should be picked up from
  the mailbox and not sent by the website form. Automated tests cover it
  with made-up emails in the real layout.
- **Slack:** simulated. Each brief is shown on the test page. Nothing has
  been posted to Slack by the solution.

Acceptance here proves that the capability sorts and briefs correctly. It
does not prove either connection. Both must be checked against the real
systems before the release goes live.

## Known limitations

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
