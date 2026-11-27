---
name: discover
description: Run Stage 1 (Discover) of a Meritus engagement. Builds the inventory of the client's problems, then for the chosen problem traces its steps and owners and drafts measures, from client-provided documents, data and interview notes, for the consultant to review. Use when asked to start or continue Discover, or to prepare the Problem Defined proof point.
---

# Stage 1: Discover

Goal: the client's problems are listed and ordered, and the one chosen is
understood well enough to act on: when it is felt, where in the chain it
breaks, who owns each part, and how it will be measured. No technology is
discussed. You draft; the Meritus lead and the client decide.

## Before you start

1. Run `meritus status`. Stop if `engagement.yaml` has no people; ask the
   consultant who the sponsor, owners and Meritus lead are.
2. Run `meritus source list`. For each file it reports as not registered,
   ask the consultant what it is, who provided it, how sensitive it is and
   whether it holds personal data, then register it with `meritus source
   add`, passing their answers as options. The classification is the
   consultant's decision, never yours. Do not read an unregistered file. Do not read `restricted` material unless
   the Meritus lead tells you to in this session.

## The five steps

### 1. Listen

Record every problem the client has raised in
`01-discover/problem-inventory.yaml`, in their words, with its owner and how
often it bites. Do not filter, merge or solve.

### 2. Rate and order

Ratings belong to people. Propose them, with a one-line reason each, for the
consultant to settle with the client:

- **Expected value** is the client's call. Leave `value_rated_by` to them.
- **Expected complexity** is Meritus's call. Leave `complexity_rated_by` to
  the consultant. Use the definitions in the file.

Suggest the order the ratings imply: most value for least complexity first.
The sponsor confirms it and chooses what to define now. Stop here until they
have: do not pick the problem yourself.

### 3. Trace the chosen problem

In `01-discover/process-trace.yaml`, walk the problem step by step and name
the client person who answers for each step. Mark where work waits or is
lost. Every change of owner between steps is a hand-off; look hardest there.

Write `problem-statement.md` in the client's language, with no product names
and no solution ideas. Under **When it is felt**, say how often the problem
bites and what triggers it, such as a payroll date or a month-end.

### 4. Set measures that can direct action

In `01-discover/success-measures.yaml`:

- Read each measure at least as often as the problem is felt. A problem felt
  monthly cannot be steered by a quarterly number.
- Where a measure crosses a hand-off, also measure each side, so it is clear
  who should act.
- Offer at least one measure as a share against a threshold the client
  already uses, such as "paid within 30 days", not only averages.
- Write the method in the words the owner would use. No field or file names.
- Say how each will be read again after launch, and what would have to be
  recorded that is not recorded today. If the answer is "something new",
  that is work for the roadmap: say so.
- A baseline must come from a source you can point to. If none exists, say
  what data would establish one. Never estimate one.

### 5. Check the evidence

In `current-state-map.md`, under **Reconciliation**, compare each data source
with what the client says about the size of their business. If a file holds
180 jobs and the client describes 9,000 visits a year, that is a question to
ask, not a detail to pass over.

List everything taken as true but not confirmed under **Assumptions** in the
problem statement. The sponsor accepts them by signing, so write each so that
a busy owner would notice it.

## Finish

Run `meritus check problem-defined` and fix what you can. Then report to the
consultant: the inventory and suggested order, what you drafted, the
assumptions, and what still blocks the proof point. The consultant reviews with the
client and records the approvals; you never do.
