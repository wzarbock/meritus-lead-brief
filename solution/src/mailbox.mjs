// Pick up lead emails from the Meritus Outlook mailbox.
//
// The website emails every contact-form submission to the mailbox with a
// fixed subject and a table of fields. This asks Microsoft Graph for emails
// with that subject, and only those, and hands each one on to be sorted.
//
// Live: the mailbox named in LEAD_MAILBOX, read with an app registered in
// Meritus's Microsoft 365. Simulated: made-up emails in the same layout.

import { createHash } from "node:crypto";
import { receive } from "./intake.mjs";

export const LEAD_SUBJECT = process.env.LEAD_SUBJECT || "Contact Form Lead from Meritus USA";
export const LEAD_SENDER = (process.env.LEAD_SENDER || "info@meritususa.com").toLowerCase();

// How far back to look on each run. Emails already picked up are skipped, so
// the overlap costs nothing and covers a run that was missed.
const LOOK_BACK_MS = 24 * 60 * 60 * 1000;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });

const text = (html) => decode(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/[ \t]+/g, " ").trim();

// The label of each row in the email, mapped to the field it fills.
const LABELS = {
  "name": "name", "full name": "name",
  "company": "company",
  "email": "email",
  "phone": "phone", "phone (mobile preferred)": "phone",
  "country": "country",
  "requesta": "request", "request": "request",
};

// Read the table of fields out of a lead email's HTML. Unknown rows are ignored.
export function parseLeadEmail(html) {
  const fields = {};
  for (const row of html.matchAll(/<tr[^>]*>\s*<t[hd][^>]*>([\s\S]*?)<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi)) {
    const field = LABELS[text(row[1]).toLowerCase()];
    if (field && !(field in fields)) fields[field] = text(row[2]);
  }
  return fields;
}

export function isLeadEmail(message) {
  return (
    (message.subject ?? "").trim() === LEAD_SUBJECT &&
    (message.from?.emailAddress?.address ?? "").toLowerCase() === LEAD_SENDER
  );
}

const marker = (message) => "mail/" + createHash("sha256").update(message.internetMessageId || message.id).digest("hex").slice(0, 32);

// fetchMessages(since) -> [{ id, internetMessageId, subject, from, receivedDateTime, body: { content } }]
export async function pickUpMail({ store, fetchMessages, mode, now = new Date() }) {
  const messages = await fetchMessages(new Date(now - LOOK_BACK_MS));
  let taken = 0;
  for (const message of messages.filter(isLeadEmail)) {
    const key = marker(message);
    if (await store.get(key)) continue;
    const result = await receive(parseLeadEmail(message.body?.content ?? ""), {
      store, mode, now: new Date(message.receivedDateTime),
    });
    // Marked even when it could not be used, so it is not tried again every minute.
    await store.set(key, { received: message.receivedDateTime, picked_up: now.toISOString(), stored: result.ok ? result.id : null });
    if (result.ok) taken++;
    else console.error("mailbox: a lead email could not be used:", result.reason);
  }
  return taken;
}

// --- Microsoft Graph ---------------------------------------------------------

async function token(env, fetchFn) {
  const res = await fetchFn(`https://login.microsoftonline.com/${env.MS_TENANT_ID}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: env.MS_CLIENT_ID,
      client_secret: env.MS_CLIENT_SECRET,
      scope: "https://graph.microsoft.com/.default",
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new Error(`Microsoft 365 did not accept the sign-in (${body.error ?? res.status}).`);
  return body.access_token;
}

export function graphMailbox(env = process.env, fetchFn = fetch) {
  for (const name of ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET", "LEAD_MAILBOX"]) {
    if (!env[name]) throw new Error(`The mailbox is set to live but ${name} is missing.`);
  }
  return async (since) => {
    const access = await token(env, fetchFn);
    // Microsoft 365 is asked only for emails with the lead subject, so no
    // other email in the mailbox is ever sent to the solution. The permission
    // itself covers the whole mailbox; this limits what is asked for.
    const subject = LEAD_SUBJECT.replace(/'/g, "''");
    const query = new URLSearchParams({
      $filter: `receivedDateTime ge ${since.toISOString()} and subject eq '${subject}'`,
      $orderby: "receivedDateTime",
      $top: "50",
      $select: "id,internetMessageId,subject,from,receivedDateTime,body",
    });
    const res = await fetchFn(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env.LEAD_MAILBOX)}/messages?${query}`, {
      headers: { authorization: `Bearer ${access}`, prefer: 'outlook.body-content-type="html"' },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`The mailbox could not be read (${body.error?.code ?? res.status}).`);
    return body.value ?? [];
  };
}

// Simulated: nothing arrives on its own. Leads are sent from the test page.
export const simulatedMailbox = () => async () => [];

export function defaultMailbox(mode, env = process.env) {
  return mode === "live" ? graphMailbox(env) : simulatedMailbox();
}
