# Evidence: CAP-002 Company research in the brief

Prepared by Meritus to support the business's acceptance testing. The
acceptance results themselves are in results.yaml and are the client's.

## Automated tests

Run on November 29, 2026 with `npm test` in the `solution` folder: 33 tests,
33 passed. 12 of them cover CAP-002, including acceptance scenarios AC-001
and AC-003 to AC-008 with a stand-in for the web search. They show that the
solution handles each kind of research result correctly. They do not show
that the research itself is accurate; only the business's own testing with
companies it knows can show that, which is scenario AC-002.

## Where it was tested

The business tests on the test page at meritus-lead-brief.netlify.app, in
Bill's personal Netlify team for this trial. Research there is real: the AI
model searches the live web. CAP-002 connects to no system of Meritus's own.

Meritus ran one check of its own on November 29, 2026, with a large public
company: four points came back in 13 seconds, each with a source that the
solution confirmed came from the search.

## Known limitations

- Research can be wrong. Every point names its source so that Bill can
  check it, and the brief says so.
- The solution fills up to five points. In Bill's first test the fifth point
  largely repeated the third.
- Sources vary in quality. Lead-listing sites can appear alongside the
  company's own pages and official directories.
- If the search results are not visible to the solution, it cannot confirm
  that a source came from the search; the brief then says the sources could
  not be checked. This has not yet been seen in practice.
- Sorting and delivery run in a background job, which departs from the
  design. It is recorded on change CH-002.
