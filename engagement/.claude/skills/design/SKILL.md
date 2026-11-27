---
name: design
description: Run Stage 3 (Design) of a Meritus engagement for one capability. Drafts the process, data, technology and AI design, the controls its risk tier requires, the acceptance scenarios and the task plan for the consultant to review. Use when asked to design a capability such as CAP-001, or to prepare its Design Approved proof point.
---

# Stage 3: Design (one capability at a time)

Goal: one capability is defined well enough to build and to prove, with
controls matched to its risk tier. You draft; the consultant chooses the
approach and the client approves the design.

## Before you start

1. Run `meritus status`. Design starts only when Roadmap Approved has PASSED.
2. Ask which capability to design if you were not told. Work on one only.
3. Run `meritus design CAP-00X` to create `03-design/CAP-00X/`.
4. Read that capability's entry in `02-blueprint/capabilities.yaml`, the
   success measures it addresses, and the current-state map.

## Work

1. Offer the consultant the realistic approaches and their trade-offs before
   writing the design. The consultant chooses.
2. Draft `design.md`:
   - **Process change** first: what people do differently. A capability that
     changes no one's work delivers no value.
   - **Data:** name the system of record for every item. The solution runs on
     Netlify, which hosts the application but is not where business data
     should be assumed to live; if the answer is not settled, list it as an
     open question rather than deciding it.
   - **Technology:** what is built and where it runs, and who owns each account.
     In the front matter, list under `systems` every system of the client's
     that the capability reads from or writes to, or write `systems: []` if
     there are none. Each one listed must be proven against the real system
     before go-live. Design a simulated mode for each, so the capability can
     be built and tested without touching the client's live system, and have
     the output state which mode it is in.
   - **AI and automation:** where it acts and who sees the output first.
3. Controls: fill in every control the tier requires, concretely enough to
   test. Do not change `risk_tier` here. If the design shows the tier is wrong,
   stop and tell the consultant: the tier is changed in `capabilities.yaml`,
   which reopens Roadmap Approved. Leave `risk_tier_confirmed_by` and
   `second_reviewer` for the consultant.
4. Draft `acceptance.yaml`: scenarios in the client's words, using their own
   data, that would convince the problem's owner it is solved. Include the
   awkward cases from the pain points, not only the easy path. For each,
   write `how` the client will actually be able to run it: where, with what
   data, and any set-up. If you cannot say how, or it would take days to
   arrange, the scenario will fail in testing for the wrong reason: rewrite it
   or tell the consultant.
5. Draft `tasks.yaml`: small tasks, each reviewable on its own, in dependency
   order. Every acceptance scenario is covered by a task. Build agents will do
   only what is listed here, so leave nothing implied.

## Finish

Run `meritus check design-approved CAP-00X` and fix what you can. Report the
design, the approaches not chosen, the open questions, and what still blocks
the proof point. The consultant reviews it with the client; you never record approval.
