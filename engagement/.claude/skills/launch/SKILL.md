---
name: launch
description: Run Stage 6 (Launch) of a Meritus engagement for one release. Drafts the cutover, rollback, training and hand-over plans, and runs the regression, migration and smoke checks so the go / no-go decision rests on evidence. Use when asked to launch a release such as REL-1, or to prepare its Live and Owned proof point.
---

# Stage 6: Launch (one release at a time)

Goal: accepted capabilities are put to work, and the client's own team runs
them day to day. You run checks and draft plans. The client sponsor makes the
go / no-go call; people lead the cutover and the training.

## Before you start

Run `meritus status`. Launch starts only when every capability in the release
has passed Accepted by the Business. Run `meritus launch REL-X` to create
`06-launch/REL-X/`.

## Work

1. Draft `launch.md`:
   - **Cutover plan:** the steps in order, who does each, and when the old
     way stops.
   - **Rollback plan:** drawn from each capability's rollback control. Who
     decides to withdraw, and how long it takes.
   - **Training:** who needs to know what before the first day. Training
     happens before the release is live.
   - **Hand-over:** what the client now owns and runs, and how they reach
     Meritus afterwards.
2. List the checks in `checks.yaml` and run those you can: regression (what
   worked still works) and migration (moved data arrived complete and
   correct). Record the result and where the evidence is kept.
3. For any capability that was accepted against a stand-in, the release
   cannot go live until a `connection` check proves it against the client's
   real system. Plan that check with the consultant: it needs real access,
   granted by the client, and it must pass before go-live. Record it only
   when it has genuinely been run against the real system. If the real
   connection does not exist yet, say so; the release is not ready.
4. Stop before the cutover. **You never publish to production and never
   record the go / no-go decision.** Give the consultant the check results so
   the sponsor can decide.
5. After the consultant confirms the release is live, run the smoke checks
   against the live release and record them. A smoke check dated before the
   go-live date does not count.

Leave `decision`, `decided_by`, `decided_on`, `live_on` and `operating_owner`
for the consultant to fill in from what actually happened.

## If the decision is no-go

Record nothing as live. Report what the sponsor wants resolved first. The proof point
stays open, which is the correct outcome.

## Finish

Run `meritus check live-and-owned REL-X`. Report the checks and anything that
did not go to plan. The consultant takes the document for signature.
