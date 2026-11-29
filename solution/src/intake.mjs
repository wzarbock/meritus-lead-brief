// Take one contact-form submission, as read from a lead email or sent from
// the test page, check it is complete enough to use, and store it to be sorted.

import { randomUUID } from "node:crypto";

const FIELDS = ["name", "company", "email", "phone", "country", "request"];
const MAX = { name: 200, company: 200, email: 320, phone: 60, country: 100, request: 5000 };

// The website's form calls the request field "requesta".
const ALIASES = { requesta: "request", full_name: "name", "full name": "name" };

const clean = (value) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

export function readFields(raw) {
  const fields = Object.fromEntries(FIELDS.map((f) => [f, ""]));
  for (const [key, value] of Object.entries(raw ?? {})) {
    const name = ALIASES[key.toLowerCase()] ?? key.toLowerCase();
    if (FIELDS.includes(name)) fields[name] = clean(value).slice(0, MAX[name]);
  }
  return fields;
}

// A submission is usable if there is some way to tell who sent it.
export function usable(fields) {
  return Boolean(fields.email || fields.name);
}

export async function receive(raw, { store, mode, now = new Date(), test = null }) {
  const fields = readFields(raw);
  if (!usable(fields)) return { ok: false, reason: "The submission has neither a name nor an email address." };
  const id = `${now.toISOString()}-${randomUUID().slice(0, 8)}`;
  const record = { id, received_at: now.toISOString(), fields, copies: 1, status: "pending", mode };
  if (test) record.test = test;
  await store.set(`submission/${id}`, record);
  return { ok: true, id };
}

// Compare a secret key in constant time.
export function keyMatches(given, expected) {
  if (!expected || typeof given !== "string" || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
