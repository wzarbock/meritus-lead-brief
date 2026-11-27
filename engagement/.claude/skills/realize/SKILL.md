---
name: realize
description: Run Stage 7 (Realize Value) of a Meritus engagement. Reads every agreed success measure again, builds the outcome report against the targets, and drafts the lessons and options for the next round. Use when asked to review results or value, or to prepare a Value Confirmed proof point such as RV-01.
---

# Stage 7: Realize Value (ongoing, one review at a time)

Goal: results are measured against the targets set in Discover, and the
client decides what comes next. You track the measures and build the report.
People review the value and set the next priorities.

## Before you start

Run `meritus status`. A review needs at least one release that has passed
Live and Owned. Run `meritus realize RV-0X` to create `07-realize-value/RV-0X/`.
Name reviews in order: RV-01, RV-02 and so on.

## Work

1. Read every measure in `outcome.yaml`, **using the method agreed in
   Discover, unchanged.** If the method cannot be followed, say so; do not
   substitute an easier one.
   - Read all of them, including any that have not moved or that later
     releases are meant to move.
   - Give the source and the date of each reading. Never estimate a reading.
2. Draft `review.md`:
   - **What we learned:** what moved, what did not, and why. Be as plain about
     what fell short as about what worked. Note anything else that changed in
     the business in the period and could explain a result on its own.
   - **Adjustments:** what should change, including whether any problem's
     expected value or complexity in the inventory should be revised.
   - **Next round:** lay out the options, with your reasoning: carry on with
     the roadmap, take up the next problem in the inventory, pause, or close.
3. Leave `next_step`, `next_problem` and `decided_by` for the consultant. The
   decision is the client sponsor's.

If a measure moved the wrong way, report it as prominently as the ones that
improved. The report is only worth signing if it would also have shown a
failure.

## Finish

Run `meritus check value-confirmed RV-0X`. Report the readings and what still
blocks the proof point. If the sponsor chooses the next problem, the engagement
returns to Discover for it, with the inventory's ratings updated.
