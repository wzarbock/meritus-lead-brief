// Sort every waiting submission and deliver it: a brief for what needs Bill's
// attention, the daily summary for clear sales pitches.

import { SETTLE_MS, REPEAT_WINDOW_MS } from "./config.mjs";
import { combine, sameSubmission } from "./repeats.mjs";
import { lookup, loadCompanies } from "./companies.mjs";
import { sort } from "./triage.mjs";
import { brief, summaryLine } from "./brief.mjs";
import { research } from "./research.mjs";
import { addLead, creatioLine } from "./creatio.mjs";

const WORKING_MS = 5 * 60 * 1000;
const unavailable = async () => {
  throw new Error("Switched off on the test page.");
};

async function all(store, prefix) {
  const keys = await store.list(prefix);
  return (await Promise.all(keys.map((k) => store.get(k)))).filter(Boolean);
}

// settle: false processes everything waiting at once (the test page).
//
// Records sent from the test page carry "test": they do not wait to settle,
// always go to the preview page and never to Slack, and can ask for the AI
// or the research to be unavailable.
export async function processPending({ store, classify, researcher, post, testPost, creatio, testCreatio, mode, now = new Date(), settle = true }) {
  const records = await all(store, "submission/");
  if (creatio) await retryCreatio({ store, records, post, testPost, creatio, testCreatio, now });
  // A record another run began less than five minutes ago is left to it.
  const pending = records.filter(
    (r) => r.status === "pending" || (r.status === "working" && now - new Date(r.working_since) > WORKING_MS),
  );
  const ready = pending.filter((r) => r.test || !settle || now - new Date(r.received_at) >= SETTLE_MS);
  if (!ready.length) return [];
  for (const r of ready) await store.set(`submission/${r.id}`, { ...r, status: "working", working_since: now.toISOString() });

  const companies = await loadCompanies(store);
  const done = [];
  // Late repeats of something already delivered are counted, not briefed again.
  const delivered = records.filter((r) => ["briefed", "held"].includes(r.status) && now - new Date(r.received_at) <= 2 * REPEAT_WINDOW_MS);

  // Include waiting records not yet settled, so a group is never split.
  const waiting = records.filter((r) => r.status === "pending" || ready.some((x) => x.id === r.id));
  const groups = combine(waiting).filter((g) => ready.some((r) => r.id === g.id));
  for (const group of groups) {
    for (const id of group.repeats) {
      const repeat = await store.get(`submission/${id}`);
      await store.set(`submission/${id}`, { ...repeat, status: "repeat", repeat_of: group.id });
    }
    const earlier = delivered.find((d) => sameSubmission(d, group));
    if (earlier) {
      await store.set(`submission/${earlier.id}`, { ...earlier, copies: earlier.copies + group.copies });
      await store.set(`submission/${group.id}`, { ...(await store.get(`submission/${group.id}`)), status: "repeat", repeat_of: earlier.id });
      continue;
    }

    const test = group.test;
    const label = test ? "simulated" : mode;
    const match = lookup(group.fields, companies);
    const triage = await sort(group.fields, match.relationship, test?.ai_unavailable ? unavailable : classify);
    const record = {
      id: group.id, received_at: group.received_at, fields: group.fields, copies: group.copies, mode: label,
      relationship: match.relationship, matched_on: match.matched_on, ...triage,
    };
    if (test) record.test = test;
    const hold = triage.sorted && triage.kind === "sales_pitch" && triage.certainty === "clear";
    if (hold) {
      record.status = "held";
    } else {
      // A lead that could not be sorted is delivered at once, without research.
      if (researcher && triage.sorted) {
        record.research = await research(record, test?.research_unavailable ? unavailable : researcher);
      }
      // The lead goes to Creatio in the same step as the brief. The result is
      // stored first, so a fault in Slack cannot cause a second lead later.
      if (creatio) {
        const kept = (await store.get(`submission/${record.id}`))?.creatio;
        record.creatio = kept?.status === "added" || kept?.status === "exists"
          ? kept
          : await addLead({ ...record, creatio: kept }, { store, creatio: test ? testCreatio ?? creatio : creatio, now: test ? new Date(Date.now() + (record.test?.month_later ? 31 * 24 * 60 * 60 * 1000 : 0)) : now });
        await store.set(`submission/${record.id}`, { ...record, status: "working", working_since: now.toISOString() });
      }
      const delivered_at = new Date();
      await (test ? testPost : post)(brief(record, label), test ? delivered_at : now, record.id);
      record.status = "briefed";
      record.briefed_at = (test ? delivered_at : now).toISOString();
    }
    await store.set(`submission/${record.id}`, record);
    done.push(record);
  }
  return done;
}

// A lead Creatio could not take is tried again on every run for 24 hours.
// Bill is told in Slack when it is added, or when to add it by hand.
async function retryCreatio({ store, records, post, testPost, creatio, testCreatio, now }) {
  for (const r of records.filter((x) => x.status === "briefed" && x.creatio?.status === "pending")) {
    const result = await addLead(r, { store, creatio: r.test ? testCreatio ?? creatio : creatio, now });
    r.creatio = result;
    await store.set(`submission/${r.id}`, r);
    if (result.status === "pending") continue;
    const who = `${r.fields.name || "No name"}${r.fields.company ? `, ${r.fields.company}` : ""}`.replace(/[<>&]/g, "");
    await (r.test ? testPost : post)(`*Creatio update:* ${who}\n${creatioLine(result)}`, now, r.id);
  }
}

const dayOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(iso));

// One line for the day's held pitches. Nothing is posted on a day with none.
// test: true summarises only what was sent from the test page; otherwise only real submissions.
export async function postDailySummary({ store, post, mode, now = new Date(), test = false }) {
  const today = dayOf(now.toISOString());
  const held = (await all(store, "submission/")).filter(
    (r) => r.status === "held" && !r.summarised_at && dayOf(r.received_at) <= today && Boolean(r.test) === test,
  );
  const line = summaryLine(held, mode);
  if (!line) return { posted: false, held: 0 };
  await post(line, now);
  for (const r of held) await store.set(`submission/${r.id}`, { ...r, summarised_at: now.toISOString() });
  return { posted: true, held: held.length };
}
