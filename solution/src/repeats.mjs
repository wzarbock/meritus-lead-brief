// Combine repeated submissions: same sender, same request, within the window.

import { REPEAT_WINDOW_MS } from "./config.mjs";

const norm = (s) => (s ?? "").toLowerCase().replace(/\s+/g, " ").trim();

export function sameSubmission(a, b) {
  const sender = (r) => norm(r.fields.email) || norm(r.fields.name);
  return (
    Boolean(a.test) === Boolean(b.test) &&
    sender(a) === sender(b) &&
    norm(a.fields.request) === norm(b.fields.request) &&
    Math.abs(new Date(a.received_at) - new Date(b.received_at)) <= REPEAT_WINDOW_MS
  );
}

// Given records in arrival order, return the ones to keep, each carrying the
// number of copies received and the fullest version of each field.
export function combine(records) {
  const kept = [];
  for (const record of records) {
    const first = kept.find((k) => sameSubmission(k, record));
    if (!first) {
      kept.push({ ...record, fields: { ...record.fields }, repeats: [] });
      continue;
    }
    first.copies += record.copies;
    first.repeats.push(record.id);
    for (const [name, value] of Object.entries(record.fields)) {
      if (value.length > first.fields[name].length) first.fields[name] = value;
    }
  }
  return kept;
}
