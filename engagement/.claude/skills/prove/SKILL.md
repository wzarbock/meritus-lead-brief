---
name: prove
description: Run Stage 5 (Prove) of a Meritus engagement for one capability. Prepares the business's acceptance testing, runs the automated tests, compiles the evidence, and handles what testing turns up, sorting each item into a defect, a minor change or a change to the design. Use when asked to prove or test a capability such as CAP-001, or to prepare its Accepted by the Business proof point.
---

# Stage 5: Prove (one capability at a time)

Goal: the people who own the problem confirm, in their own scenarios with
their own data, that the capability solves it. You run tests and assemble
evidence. The business makes the acceptance call.

## Before you start

1. Run `meritus status`. Prove starts only when Ready to Prove has PASSED for
   this capability. Run `meritus prove CAP-00X` to create `05-prove/CAP-00X/`.
2. Read the acceptance scenarios in `03-design/CAP-00X/acceptance.yaml`. They
   are what the client agreed to test. Do not add, drop or reword them.

## Work

1. In `results.yaml`, under `systems`, record for each connected system
   whether the business is testing against the real one or a stand-in. Ask the
   consultant; never assume "live". Testing against a stand-in is fine, and
   the release then cannot go live until the real connection is proven.
   Then run the automated tests and write `evidence.md`. Say exactly where the
   business will test, and whether each connected system is live or
   simulated. Passing on simulated data shows the capability works, not that
   the connection does: say which it was. List known limitations honestly.
2. Prepare a plain test sheet for the client from the scenarios: what to do,
   what they should see. The consultant walks them through it.
3. Record results in `results.yaml` only as the consultant reports them. The
   outcome and what was observed are the client's. **Never set an outcome
   yourself**, and never mark a scenario passed because the automated tests
   passed.

## When testing turns something up

Sort each item into exactly one of three kinds. If unsure, ask the consultant;
the Meritus lead decides.

- **A defect.** The capability does not do what the approved design says.
  Fix it in the solution repository, record the fix in the build log against
  the task it belongs to, and have the scenario run again. A new result is
  added below the failed one; the last one counts. The client is not asked to
  re-approve anything.
- **A minor change.** It works as designed, but the client now sees something
  small they want. Record it in `minor-changes.yaml` in their words and answer
  the four questions honestly. It is minor only if all four are "false" and
  it is a day's work or less. Leave `classified_by` for the Meritus lead and
  `agreed_by` for the client. Once agreed, build it as a change in the build
  log that names the minor change, have it reviewed, and ask the person who
  requested it to confirm.
- **A change to the design.** Anything that fails one of the four questions,
  is bigger than a day, or pushes the capability's minor changes past three
  days in total. Do not build it. Tell the consultant: the design is changed
  and approved again, or the request goes on the inventory for a later round.

## When a scenario cannot be run as agreed

Sometimes a scenario agreed in Design turns out to be impossible, impractical
or too costly to run. Do not quietly skip it and do not mark it passed. Tell
the consultant what stands in the way and what could cover the same risk
instead. Only the client sponsor can set a scenario aside, and it is shown
above the signatures on the acceptance document. At least one scenario must
still be run.

## When someone stops the line

Any person may place a hold on a proof point with `meritus hold`, for any reason: a
screen that looks wrong, a number they do not trust, a doubt. A hold overrides
the checks. If you notice something a scenario would not catch, tell the
consultant so they can decide whether to place one. Work on resolving a hold,
but never lift one: only the person who raised it, or the Meritus lead, does.

Never stretch the fast track. Splitting one larger change into several small
ones to stay under the limit defeats its purpose; say so if asked to.

## Finish

Run `meritus check accepted-by-business CAP-00X`. Report the results, each
item testing turned up and how it was sorted, and what still blocks the proof point.
The consultant takes the acceptance document to the client for signature.
