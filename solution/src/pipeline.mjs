// Sort every waiting submission and deliver it: a brief for what needs Bill's
// attention, the daily summary for clear sales pitches.

import { SETTLE_MS, REPEAT_WINDOW_MS } from "./config.mjs";
import { combine, sameSubmission } from "./repeats.mjs";
import { lookup, loadCompanies } from "./companies.mjs";
import { sort } from "./triage.mjs";
import { brief, summaryLine } from "./brief.mjs";

async function all(store, prefix) {
  const keys = await store.list(prefix);
  return (await Promise.all(keys.map((k) => store.get(k)))).filter(Boolean);
}

// settle: false processes everything waiting at once (the test page).
export async function processPending({ store, classify, post, mode, now = new Date(), settle = true }) {
  const records = await all(store, "submission/");
  const pending = records.filter((r) => r.status === "pending");
  const ready = settle ? pending.filter((r) => now - new Date(r.received_at) >= SETTLE_MS) : pending;
  if (!ready.length) return [];

  const companies = await loadCompanies(store);
  const done = [];
  // Late repeats of something already delivered are counted, not briefed again.
  const delivered = records.filter((r) => r.status !== "pending" && r.status !== "repeat" && now - new Date(r.received_at) <= 2 * REPEAT_WINDOW_MS);

  // Include waiting records not yet settled, so a group is never split.
  const groups = combine(pending).filter((g) => ready.some((r) => r.id === g.id));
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

    const match = lookup(group.fields, companies);
    const triage = await sort(group.fields, match.relationship, classify);
    const record = {
      id: group.id, received_at: group.received_at, fields: group.fields, copies: group.copies, mode,
      relationship: match.relationship, matched_on: match.matched_on, ...triage,
    };
    const hold = triage.sorted && triage.kind === "sales_pitch" && triage.certainty === "clear";
    if (hold) {
      record.status = "held";
    } else {
      await post(brief(record, mode), now);
      record.status = "briefed";
      record.briefed_at = now.toISOString();
    }
    await store.set(`submission/${record.id}`, record);
    done.push(record);
  }
  return done;
}

const dayOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(iso));

// One line for the day's held pitches. Nothing is posted on a day with none.
export async function postDailySummary({ store, post, mode, now = new Date() }) {
  const today = dayOf(now.toISOString());
  const held = (await all(store, "submission/")).filter((r) => r.status === "held" && !r.summarised_at && dayOf(r.received_at) <= today);
  const line = summaryLine(held, mode);
  if (!line) return { posted: false, held: 0 };
  await post(line, now);
  for (const r of held) await store.set(`submission/${r.id}`, { ...r, summarised_at: now.toISOString() });
  return { posted: true, held: held.length };
}
