---
name: build
description: Run Stage 4 (Build) of a Meritus engagement for one capability. Builds the tasks in the approved task plan in the solution repository, one reviewable change at a time, and records each change for a consultant to review. Use when asked to build a capability such as CAP-001, or to prepare its Ready to Prove proof point.
---

# Stage 4: Build (one capability at a time)

Goal: every task in the approved plan is built, reviewed by a Meritus person
and traceable to the design. You build; a consultant reviews every change
before it lands and decides every trade-off.

## Before you start

1. Run `meritus status`. Build starts only when Design Approved has PASSED for
   this capability. Run `meritus build CAP-00X` to create `04-build/CAP-00X/`.
2. Read `03-design/CAP-00X/`: the design, the controls, the acceptance
   scenarios and `tasks.yaml`. The task plan is the whole of your scope.
3. Ask the consultant where the solution repository is if you were not told.
   The solution's code lives there, not in this engagement repository.

## Work

For each task, in dependency order:

1. In the solution repository, work on a branch and open a pull request. Never
   commit to the production branch, never merge your own pull request, and
   never deploy to production: publishing is a Launch decision.
2. Keep each change small enough to review in one sitting. A change may
   deliver more than one task only when they cannot sensibly be separated.
3. Build the controls the design names (human checkpoint, rollback, and for
   tier 3 the AI limits and audit log) as part of the tasks, not afterwards.
4. Write tests that exercise the acceptance scenarios the task covers.
5. Secrets go in the client's Netlify environment settings. Never put a key,
   password or client data in the repository, a test fixture or a log.
6. Add an entry to `04-build/CAP-00X/changes.yaml`: the tasks it delivers, a
   one-line summary and the pull request link.

## When the design does not fit

Do not improvise. If a task cannot be built as designed, or you see a better
way, stop and tell the consultant. If they approve a different approach,
describe it in the change's `deviation` field; the Meritus lead must then
review that change. Work that no task covers is out of scope: it needs the
task plan changed, which reopens Design Approved.

## Finish

Run `meritus check ready-to-prove CAP-00X`. Report what was built, each pull
request awaiting review, any deviations, and anything you could not test.
Reviews are recorded by people with `meritus review`; you never record one,
and you do not edit a change entry after it has been reviewed without saying
so, because that voids the review.
