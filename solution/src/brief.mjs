// The brief Bill reads, in a fixed layout. Slack's own text format.

import { KINDS } from "./triage.mjs";
import { creatioLine } from "./creatio.mjs";

const RELATIONSHIP = { customer: "existing customer", prospect: "known prospect", supplier: "known supplier", "not known": "not known to Meritus" };

const when = (iso) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" }).format(new Date(iso)) + " ET";

// Stop Slack from turning sender-supplied text into links or mentions.
const safe = (s) => (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// A Slack link to a source. The address is ours to format, so characters
// that would break out of the link are removed.
const link = (url, label) => `<${url.replace(/[<>|\s]/g, "")}|${safe(label)}>`;

export function headline(record) {
  if (!record.sorted) return "Website lead: not sorted";
  const rel = record.relationship === "not known" ? "" : `${RELATIONSHIP[record.relationship]}, `;
  const kind = record.kind === "sales_pitch" ? "possible sales pitch" : KINDS[record.kind];
  return `Website lead: ${rel}${kind}`;
}

export function brief(record, mode) {
  const f = record.fields;
  const lines = [];
  lines.push(`*${safe(headline(record))}*${mode === "simulated" ? "  (SIMULATED)" : ""}`);
  lines.push("");
  lines.push(`*${safe(f.name) || "No name"}*${f.company ? `, ${safe(f.company)}` : ""}`);
  lines.push([f.email, f.phone, f.country].filter(Boolean).map(safe).join(" · "));
  lines.push(`Received ${when(record.received_at)}${record.copies > 1 ? `, sent ${record.copies} times` : ""}`);
  lines.push("");
  lines.push("*What they asked*");
  lines.push(f.request ? `> ${safe(f.request).slice(0, 1500)}` : "_Nothing._");
  lines.push("");
  if (record.sorted) {
    lines.push("*Triage*");
    lines.push(`• Kind: ${KINDS[record.kind]}${record.certainty === "unsure" ? " (not certain)" : ""}`);
    lines.push(`• Relationship: ${RELATIONSHIP[record.relationship]}${record.matched_on ? ` (matched on ${record.matched_on})` : ""}`);
    if (record.summary) lines.push(`• In short: ${safe(record.summary)}`);
    if (record.reason) lines.push(`• Why: ${safe(record.reason)}`);
  } else {
    lines.push("_The AI service was not available, so this was not sorted. It is shown as received._");
    lines.push(`• Relationship: ${RELATIONSHIP[record.relationship]}`);
  }
  const r = record.research;
  if (r) {
    lines.push("");
    lines.push("*About the company*");
    if (r.status === "done") {
      for (const p of r.points) lines.push(`• ${safe(p.text)} (${link(p.source, p.host)})`);
      if (!r.sources_confirmed) lines.push("_The sources could not be checked against the search results._");
    } else {
      lines.push(`_${safe(r.reason)}_`);
    }
  }
  const creatio = creatioLine(record.creatio);
  if (creatio) {
    lines.push("");
    lines.push("*Creatio*");
    lines.push(creatio);
  }
  const checks = [...(record.checks ?? [])];
  if (r?.status === "done") checks.push("The company research is from public web pages and may be wrong; follow the sources.");
  if (checks.length) {
    lines.push("");
    lines.push("*Check before replying*");
    for (const c of checks) lines.push(`• ${safe(c)}`);
  }
  return lines.join("\n");
}

export function summaryLine(held, mode) {
  if (!held.length) return null;
  const who = held.map((r) => `${safe(r.fields.name) || "No name"}${r.fields.company ? ` (${safe(r.fields.company)})` : ""}`).join("; ");
  const n = held.length;
  return `*${n} sales pitch${n === 1 ? "" : "es"} held today*${mode === "simulated" ? "  (SIMULATED)" : ""}\n${who}`;
}
