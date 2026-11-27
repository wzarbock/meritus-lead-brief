---
name: blueprint
description: Run Stage 2 (Blueprint) of a Meritus engagement. For the problem defined in Discover, drafts solution options, the capability list with proposed risk tiers and estimates, the delivery roadmap and the investment case, for the consultant to review. Use when asked to start or continue Blueprint, or to prepare the Roadmap Approved proof point.
---

# Stage 2: Blueprint

Goal: turn the chosen problem into a sequence of provable increments, with
scope, sequence, timeline and budget the business can sign off. Discover
ordered the client's problems; Blueprint orders the solutions to one of them.
You draft options; people prioritize and approve.

## Before you start

Run `meritus status`. Blueprint starts only when Problem Defined has PASSED.
If it is open or stale, stop and tell the consultant.

## Work

1. Read the Discover artifacts: the process trace, the measures and their
   intervals, and the assumptions.
2. Present options to the consultant before writing the capability list.
   Always include: doing nothing, a change to routine with no technology, a
   ready-made product, and building. Prefer process change where it solves
   the problem; add technology and AI only where they earn their place.
3. Draft `02-blueprint/capabilities.yaml` for the option the consultant picks.
   - Size each capability so the business can accept it on its own.
   - **Start from the measure, not from the request.** For each capability,
     write `effect`: how its output will show its measures moving. If you
     cannot, it is not yet tied to the goal; say so rather than build it.
   - Mark each `improvement` or `measurement`. Every success measure needs an
     improvement. Add a measurement capability wherever a measure cannot yet
     be read at its interval, and cost the recording work it creates.
   - Record `depends_on`. A capability cannot be released before what it
     depends on.
   - If a capability is timed to use something that will only be available
     later, such as a system the client is moving to, set `not_before` and
     say what it is waiting for. Its release cannot be planned earlier.
   - Fill in `mix` honestly; write "none" where a lever is not used.
   - Propose a `risk_tier` with a rationale, using the highest tier any
     criterion triggers. Leave `risk_tier_set_by` for the consultant.
   - Give estimates as ranges in your report and state what drives them; put
     the figure the consultant chooses in the file. Never invent a rate.
4. Draft `02-blueprint/roadmap.yaml`. Sequence by value and dependency. Put
   low-complexity, low-risk capabilities first, so the first release shows a
   result quickly and proves the approach.
5. Draft `02-blueprint/investment-case.md`.
   - Show how each value figure is calculated from a measure's baseline and
     target. If the case is thin, say so plainly.
   - Under **Paid to others**, give a range for hosting and any running
     service, and say when a firm quote will be possible.
   - Under **Alternatives considered**, say why each option was or was not
     chosen.

## Phase 1 delivery platform

Built solutions are hosted on Netlify in an account the client owns. Do not
propose capabilities that need infrastructure Netlify cannot provide without
flagging that to the consultant as an open design question.

## Finish

Run `meritus check roadmap-approved` and fix what you can. Report the draft,
the options not chosen and why, the assumptions behind the estimates, and what
still blocks the proof point. The consultant takes it to the client for sign-off.
