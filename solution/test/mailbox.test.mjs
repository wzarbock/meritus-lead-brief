import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "../src/store.mjs";
import { parseLeadEmail, isLeadEmail, pickUpMail, graphMailbox } from "../src/mailbox.mjs";
import { SAMPLE_EMAILS } from "../data/sample-emails.mjs";

test("the fields are read from the email's table, with line breaks and symbols restored", () => {
  const f = parseLeadEmail(SAMPLE_EMAILS.usual.body.content);
  assert.equal(f.name, "Dana Whitlock");
  assert.equal(f.email, "dana.whitlock@northfield-instruments.example");
  assert.equal(f.request, "We are looking at AI agents.\nCould you tell us what Meritus offers & what it costs?");
});

test("the form's other labels are read the same way", () => {
  const f = parseLeadEmail(SAMPLE_EMAILS.otherLabels.body.content);
  assert.deepEqual([f.name, f.phone, f.request], ["Sam Ortega", "602-555-0188", "Please call me."]);
});

test("only emails with the lead subject, from the website's address, are leads", () => {
  assert.ok(isLeadEmail(SAMPLE_EMAILS.usual));
  assert.ok(!isLeadEmail(SAMPLE_EMAILS.notALead));
  assert.ok(!isLeadEmail(SAMPLE_EMAILS.wrongSender));
});

test("each lead email is picked up once, at the time it arrived, however often the mailbox is read", async () => {
  const store = memoryStore();
  const fetchMessages = async () => Object.values(SAMPLE_EMAILS);
  const now = new Date("2026-01-05T15:30:00Z");
  assert.equal(await pickUpMail({ store, fetchMessages, mode: "live", now }), 3);
  assert.equal(await pickUpMail({ store, fetchMessages, mode: "live", now }), 0);
  const records = await Promise.all((await store.list("submission/")).map((k) => store.get(k)));
  assert.deepEqual(records.map((r) => r.fields.name).sort(), ["Dana Whitlock", "Lee Park", "Sam Ortega"]);
  assert.ok(records.every((r) => r.status === "pending" && r.mode === "live"));
  assert.equal(records.find((r) => r.fields.name === "Dana Whitlock").received_at, "2026-01-05T15:00:00.000Z");
});

test("a lead email with no name and no email address is set aside, not retried", async () => {
  const store = memoryStore();
  const empty = { ...SAMPLE_EMAILS.usual, id: "x", internetMessageId: "<x@y>", body: { content: "<table><tr><th>Country</th><td>USA</td></tr></table>" } };
  const fetchMessages = async () => [empty];
  assert.equal(await pickUpMail({ store, fetchMessages, mode: "live" }), 0);
  assert.equal((await store.list("submission/")).length, 0);
  assert.equal((await store.list("mail/")).length, 1);
});

test("the live mailbox signs in, asks for recent mail in the one mailbox, and reports a refusal", async () => {
  const env = { MS_TENANT_ID: "t", MS_CLIENT_ID: "c", MS_CLIENT_SECRET: "s", LEAD_MAILBOX: "leads@meritus.example" };
  const calls = [];
  const ok = async (url, init) => {
    calls.push([String(url), init]);
    if (String(url).includes("login.microsoftonline.com")) return { ok: true, json: async () => ({ access_token: "tok" }) };
    return { ok: true, json: async () => ({ value: [SAMPLE_EMAILS.usual] }) };
  };
  const messages = await graphMailbox(env, ok)(new Date("2026-01-05T00:00:00Z"));
  assert.equal(messages.length, 1);
  assert.match(calls[1][0], /\/users\/leads%40meritus\.example\/messages\?/);
  assert.match(decodeURIComponent(calls[1][0]).replace(/\+/g, " "), /receivedDateTime ge 2026-01-05T00:00:00\.000Z/);
  assert.match(decodeURIComponent(calls[1][0]).replace(/\+/g, " "), /and subject eq 'Contact Form Lead from Meritus USA'/);
  assert.equal(calls[1][1].headers.authorization, "Bearer tok");

  const refused = async (url) =>
    String(url).includes("login") ? { ok: true, json: async () => ({ access_token: "tok" }) } : { ok: false, status: 403, json: async () => ({ error: { code: "ErrorAccessDenied" } }) };
  await assert.rejects(graphMailbox(env, refused)(new Date()), /ErrorAccessDenied/);
  assert.throws(() => graphMailbox({ ...env, LEAD_MAILBOX: "" }), /LEAD_MAILBOX is missing/);
});
