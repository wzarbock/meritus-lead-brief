// Add a briefed submission to Meritus's Creatio as a lead.
//
// The rule that decides what is added is fixed, not AI: every submission that
// gets a brief is added, provided it has a name or an email address. Clear
// sales pitches are held and never reach this step. The solution only ever
// adds; it never changes or deletes a Creatio record.
//
// Live: Creatio's OData 4 service, signed in with OAuth 2.0 client
// credentials. Simulated: the lead is kept for the test page instead.

import { createHash } from "node:crypto";
import { KINDS } from "./triage.mjs";

export const MARK = "Added by Meritus Lead Brief from the website form";
export const SAME_PERSON_MS = 30 * 24 * 60 * 60 * 1000; // design: "the last 30 days"
export const KEEP_TRYING_MS = 24 * 60 * 60 * 1000; // design: "for 24 hours"
export const ADD_LIMIT_MS = 10 * 1000; // the brief never waits longer than this for Creatio

const RELATIONSHIP = { customer: "an existing customer", prospect: "a known prospect", supplier: "a known supplier", "not known": "not known to Meritus" };

export function decide(record) {
  const f = record.fields ?? {};
  if (!f.name && !f.email) return { add: false, reason: "It has no name and no email address." };
  return { add: true };
}

const day = (iso) => new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "America/New_York" }).format(new Date(iso));

// What is written to Creatio: the form's fields as typed, and a note saying
// where the lead came from. No AI-written text is included.
export function leadFields(record) {
  const f = record.fields;
  const kind = record.sorted ? KINDS[record.kind] : "not sorted";
  const notes = [
    `${MARK}, ${day(record.received_at)}.`,
    `Kind: ${kind}. Company: ${RELATIONSHIP[record.relationship] ?? "not known to Meritus"}.`,
    f.country ? `Country: ${f.country}` : null,
    "",
    "Request, as typed:",
    f.request || "(none)",
  ].filter((l) => l !== null);
  return {
    // The lead's own name, as it shows in Creatio's list. Left to itself,
    // Creatio named a lead added this way "/".
    name: f.name || f.company || f.email || "",
    contact: f.name ?? "", account: f.company ?? "", email: f.email ?? "", phone: f.phone ?? "",
    country: f.country ?? "", notes: notes.join("\n"),
  };
}

const personKey = (email) => `creatio-added/${createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 32)}`;

// Add one record's lead, once. Returns what happened; never throws.
//   added    a new lead was created
//   exists   the solution added a lead for this email address in the last 30 days
//   pending  Creatio could not be reached; it will be tried again
//   skipped  the fixed rule says not to add it
export async function addLead(record, { store, creatio, now = new Date(), limitMs = ADD_LIMIT_MS }) {
  const decision = decide(record);
  if (!decision.add) return { status: "skipped", reason: decision.reason, at: now.toISOString() };
  const email = record.fields.email;
  if (email) {
    const earlier = await store.get(personKey(email));
    if (earlier && now - new Date(earlier.at) <= SAME_PERSON_MS && earlier.record !== record.id) {
      return { status: "exists", id: earlier.id, link: earlier.link ?? null, added_at: earlier.at, at: now.toISOString() };
    }
  }
  const first = record.creatio?.first_tried_at ?? now.toISOString();
  try {
    let timer;
    const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Creatio did not answer in time.")), limitMs); });
    const made = await Promise.race([creatio.add(leadFields(record), record), limit]).finally(() => clearTimeout(timer));
    if (email) await store.set(personKey(email), { id: made.id, link: made.link ?? null, at: now.toISOString(), record: record.id });
    return { status: "added", id: made.id, link: made.link ?? null, at: now.toISOString(), first_tried_at: first };
  } catch (err) {
    const gaveUp = now - new Date(first) > KEEP_TRYING_MS;
    return { status: gaveUp ? "failed" : "pending", reason: err.message, at: now.toISOString(), first_tried_at: first };
  }
}

// --- Simulated: kept for the test page -------------------------------------

export function simulatedCreatio(store) {
  return {
    mode: "simulated",
    async add(fields, record) {
      if (record?.test?.creatio_unavailable) throw new Error("Switched off on the test page.");
      const id = `SIM-${record?.id ?? Math.random().toString(36).slice(2, 10)}`;
      await store.set(`creatio/${id}`, { id, record: record?.id ?? null, at: new Date().toISOString(), fields });
      return { id, link: null };
    },
  };
}

export async function simulatedLeads(store) {
  const keys = await store.list("creatio/");
  return (await Promise.all(keys.map((k) => store.get(k)))).filter(Boolean);
}

// --- Live -------------------------------------------------------------------

// The form's fields mapped to the lead record's columns. Each name was read
// from Meritus's own Creatio on December 3, 2026. The first test lead showed
// that the lead page's "Country Name" is Meritus's own column MUCountryName,
// not CountryStr, and that the lead's name has to be set here.
export const COLUMNS = { name: "LeadName", contact: "Contact", account: "Account", email: "Email", phone: "MobilePhone", country: "MUCountryName", notes: "Commentary" };

export function liveCreatio(env = process.env, fetchFn = fetch) {
  const base = (env.CREATIO_URL ?? "").replace(/\/+$/, "");
  const identity = (env.CREATIO_IDENTITY_URL ?? "").replace(/\/+$/, "");
  const { CREATIO_CLIENT_ID: id, CREATIO_CLIENT_SECRET: secret } = env;
  if (!base || !identity || !id || !secret) throw new Error("Creatio is set to live but its address, sign-in address, client ID or secret is missing.");
  let token;
  async function signIn() {
    if (token && token.expires > Date.now() + 60_000) return token.value;
    const res = await fetchFn(`${identity}/connect/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: "client_credentials" }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.access_token) throw new Error(`Creatio did not accept the sign-in (${body.error ?? res.status}).`);
    token = { value: body.access_token, expires: Date.now() + (body.expires_in ?? 3600) * 1000 };
    return token.value;
  }
  return {
    mode: "live",
    // The names and types of the lead record's columns, read from Creatio's
    // own description of itself. No lead is read: names only, no data.
    async columns() {
      const res = await fetchFn(`${base}/0/odata/$metadata`, { headers: { authorization: `Bearer ${await signIn()}` } });
      if (!res.ok) {
        // Creatio's own explanation, shortened; it carries no lead data.
        const why = (await res.text().catch(() => "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
        throw new Error(`Creatio did not describe its records (${res.status}). ${why}`.trim());
      }
      const xml = await res.text();
      const lead = xml.match(/<EntityType Name="Lead"[^>]*>([\s\S]*?)<\/EntityType>/);
      if (!lead) throw new Error("Creatio's description has no Lead record.");
      return [...lead[1].matchAll(/<Property Name="([^"]+)" Type="([^"]+)"/g)].map((m) => ({ name: m[1], type: m[2].replace("Edm.", "") }));
    },
    async add(fields) {
      const body = {};
      for (const [from, column] of Object.entries(COLUMNS)) if (fields[from]) body[column] = fields[from];
      const res = await fetchFn(`${base}/0/odata/Lead`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", authorization: `Bearer ${await signIn()}` },
        body: JSON.stringify(body),
      });
      const made = await res.json().catch(() => ({}));
      if (res.status !== 201 || !made.Id) {
        // Creatio's own explanation: the status, its message and the more
        // specific message it tucks inside, shortened.
        const inner = made.error?.innererror;
        const why = [res.status, made.error?.message, inner?.type, inner?.message].filter(Boolean).join(" | ").replace(/\s+/g, " ").slice(0, 400);
        throw new Error(`Creatio did not add the lead (${why}).`);
      }
      const link = env.CREATIO_LEAD_LINK ? env.CREATIO_LEAD_LINK.replace("{id}", made.Id) : null;
      return { id: made.Id, link };
    },
  };
}

export function defaultCreatio(store, mode, env = process.env) {
  return mode === "live" ? liveCreatio(env) : simulatedCreatio(store);
}

// The line the brief carries, and the follow-up sent when a retry settles it.
export function creatioLine(c) {
  if (!c) return null;
  const where = c.link ? ` <${c.link}|Open the lead>` : "";
  if (c.status === "added") return `Added to Creatio as a lead.${where}`;
  // Says only what the solution knows: it added a lead itself. It does not
  // look in Creatio, so it claims nothing about contacts or other leads there.
  if (c.status === "exists") return `No new lead added. Lead Brief already added a lead for this email address${c.added_at ? ` on ${day(c.added_at)}` : " in the last 30 days"}, so a second one was not created.${where}`;
  if (c.status === "pending") return "Not added to Creatio yet: Creatio could not be reached. The solution will keep trying for 24 hours and tell you here.";
  if (c.status === "failed") return "Not added to Creatio: it could not be reached for 24 hours. Please add this lead by hand.";
  return `Not added to Creatio. ${c.reason ?? ""}`.trim();
}
