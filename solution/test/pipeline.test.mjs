import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "../src/store.mjs";
import { receive } from "../src/intake.mjs";
import { saveCompanies, lookup } from "../src/companies.mjs";
import { processPending, postDailySummary } from "../src/pipeline.mjs";
import { simulatedSlack, outbox, liveSlack } from "../src/slack.mjs";
import { plainChecks } from "../src/triage.mjs";
import { SAMPLE_COMPANIES } from "../data/sample-companies.mjs";
import { SAMPLES } from "../data/sample-submissions.mjs";

const answers = (kind, certainty = "clear") => async () => ({ kind, certainty, summary: "Wants something.", reason: "Because." });
const down = async () => { throw new Error("unavailable"); };

async function setup() {
  const store = memoryStore();
  await saveCompanies(store, SAMPLE_COMPANIES);
  return { store, post: simulatedSlack(store), mode: "simulated", settle: false };
}
const send = (ctx, key, at) => receive(SAMPLES[key].fields, { store: ctx.store, mode: "simulated", now: new Date(at ?? "2026-01-05T15:00:00Z") });

test("AC-001: a customer asking about a new service gets a brief saying so", async () => {
  const ctx = await setup();
  await send(ctx, "customer-new-service");
  await processPending({ ...ctx, classify: answers("new_service") });
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /Website lead: existing customer, new service or capability/);
  assert.match(msg.text, /SIMULATED/);
  assert.match(msg.text, /555 number/);
});

test("AC-002: an organisation Meritus has never dealt with is reported as not known", async () => {
  const ctx = await setup();
  await send(ctx, "new-organisation-new-service");
  await processPending({ ...ctx, classify: answers("new_service") });
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /Website lead: new service or capability/);
  assert.match(msg.text, /Relationship: not known to Meritus/);
});

test("AC-003: a customer's how-to question is briefed as one", async () => {
  const ctx = await setup();
  await send(ctx, "customer-how-to");
  await processPending({ ...ctx, classify: answers("how_to") });
  assert.match((await outbox(ctx.store))[0].text, /existing customer, how-to question/);
});

test("AC-004: a clear sales pitch gets no brief and appears in the daily summary once", async () => {
  const ctx = await setup();
  await send(ctx, "sales-pitch");
  await processPending({ ...ctx, classify: answers("sales_pitch") });
  assert.equal((await outbox(ctx.store)).length, 0);
  const first = await postDailySummary({ ...ctx, now: new Date("2026-01-05T22:00:00Z") });
  assert.deepEqual(first, { posted: true, held: 1 });
  assert.match((await outbox(ctx.store))[0].text, /1 sales pitch held today[\s\S]*Jordan Pike \(ReachMore Leads\)/);
  const second = await postDailySummary({ ...ctx, now: new Date("2026-01-06T22:00:00Z") });
  assert.deepEqual(second, { posted: false, held: 0 });
});

test("a sales pitch the AI is unsure about is delivered, not held", async () => {
  const ctx = await setup();
  await send(ctx, "sales-pitch");
  await processPending({ ...ctx, classify: answers("sales_pitch", "unsure") });
  assert.match((await outbox(ctx.store))[0].text, /possible sales pitch[\s\S]*not certain/);
});

test("AC-005: the same submission three times gives one brief that says so", async () => {
  const ctx = await setup();
  for (const s of ["00", "20", "40"]) await send(ctx, "customer-new-service", `2026-01-05T15:00:${s}Z`);
  await processPending({ ...ctx, classify: answers("new_service") });
  const msgs = await outbox(ctx.store);
  assert.equal(msgs.length, 1);
  assert.match(msgs[0].text, /sent 3 times/);
});

test("a repeat arriving after the brief went out is counted, not briefed again", async () => {
  const ctx = await setup();
  await send(ctx, "customer-new-service", "2026-01-05T15:00:00Z");
  await processPending({ ...ctx, classify: answers("new_service"), now: new Date("2026-01-05T15:02:00Z") });
  await send(ctx, "customer-new-service", "2026-01-05T15:03:00Z");
  await processPending({ ...ctx, classify: answers("new_service"), now: new Date("2026-01-05T15:05:00Z") });
  assert.equal((await outbox(ctx.store)).length, 1);
});

test("AC-006: no request is briefed as unclear without asking the AI", async () => {
  const ctx = await setup();
  await send(ctx, "no-request");
  await processPending({ ...ctx, classify: async () => { throw new Error("must not be called"); } });
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /Website lead: unclear/);
  assert.match(msg.text, /No request was given/);
  assert.match(msg.text, /country field holds a phone number/);
});

test("AC-008: when the AI service is unavailable the submission still arrives, marked not sorted", async () => {
  const ctx = await setup();
  await send(ctx, "sales-pitch");
  await processPending({ ...ctx, classify: down });
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /Website lead: not sorted/);
  assert.match(msg.text, /verified contact lists/);
});

test("a new submission waits to settle before it is briefed", async () => {
  const ctx = await setup();
  await send(ctx, "customer-how-to", "2026-01-05T15:00:00Z");
  const early = await processPending({ ...ctx, settle: true, classify: answers("how_to"), now: new Date("2026-01-05T15:00:30Z") });
  assert.equal(early.length, 0);
  const later = await processPending({ ...ctx, settle: true, classify: answers("how_to"), now: new Date("2026-01-05T15:02:00Z") });
  assert.equal(later.length, 1);
});

test("free email addresses never match a company; subdomains and names do", () => {
  const list = [...SAMPLE_COMPANIES, { company: "Gmail Fans", domains: ["gmail.com"], relationship: "customer" }];
  assert.equal(lookup({ email: "x@gmail.com", company: "" }, list).known, false);
  assert.equal(lookup({ email: "x@mail.calderfreight.example", company: "" }, list).relationship, "customer");
  assert.equal(lookup({ email: "x@gmail.com", company: "calder  freight" }, list).matched_on, "company name");
});

test("sender text cannot create Slack links or mentions", async () => {
  const ctx = await setup();
  await receive({ name: "<!channel>", email: "a@b.example", requesta: "See <https://bad.example|here> & reply" }, { store: ctx.store, mode: "simulated" });
  await processPending({ ...ctx, classify: answers("unclear") });
  const [msg] = await outbox(ctx.store);
  assert.ok(!msg.text.includes("<!channel>"));
  assert.match(msg.text, /&lt;https:\/\/bad\.example\|here&gt; &amp; reply/);
});

test("the plain checks flag a test marker", () => {
  assert.ok(plainChecks({ name: "A", company: "B", phone: "", country: "", request: "test lead: hello" }).some((c) => c.includes("test")));
});

test("live Slack reports a refusal as an error", async () => {
  const post = liveSlack("token", "U1", async () => ({ ok: true, json: async () => ({ ok: false, error: "channel_not_found" }) }));
  await assert.rejects(post("hi"), /channel_not_found/);
});

// --- CAP-004: add briefed leads to Creatio -----------------------------------

import { simulatedCreatio, simulatedLeads, liveCreatio, leadFields, linkRecords, decide, MARK, KEEP_TRYING_MS } from "../src/creatio.mjs";

async function setupCreatio() {
  const ctx = await setup();
  return { ...ctx, creatio: simulatedCreatio(ctx.store) };
}

test("CAP-004 AC-001: a new-service lead is added to Creatio exactly as typed, and the brief says so", async () => {
  const ctx = await setupCreatio();
  await send(ctx, "new-organisation-new-service");
  await processPending({ ...ctx, classify: answers("new_service") });
  const [lead] = await simulatedLeads(ctx.store);
  const typed = SAMPLES["new-organisation-new-service"].fields;
  assert.equal(lead.fields.contact, typed.name);
  assert.equal(lead.fields.account, typed.company);
  assert.equal(lead.fields.email, typed.email);
  assert.equal(lead.fields.phone, typed.phone);
  assert.ok(lead.fields.notes.startsWith(MARK));
  assert.ok(lead.fields.notes.includes(typed.requesta) && lead.fields.notes.includes("Country: United States"));
  assert.match(lead.fields.notes, /Kind: new service or capability\. Company: not known to Meritus\./);
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /\*Creatio\*\nAdded to Creatio as a lead\./);
});

test("CAP-004 AC-002 and AC-003: customers' new-service requests and how-to questions are both added, with the kind in the notes", async () => {
  const ctx = await setupCreatio();
  await send(ctx, "customer-new-service");
  await processPending({ ...ctx, classify: answers("new_service") });
  await send(ctx, "customer-how-to");
  await processPending({ ...ctx, classify: answers("how_to") });
  const notes = (await simulatedLeads(ctx.store)).map((l) => l.fields.notes).join("\n");
  assert.match(notes, /Kind: new service or capability\. Company: an existing customer\./);
  assert.match(notes, /Kind: how-to question\. Company: an existing customer\./);
});

test("CAP-004 AC-004: a held sales pitch is never added", async () => {
  const ctx = await setupCreatio();
  await send(ctx, "sales-pitch");
  await processPending({ ...ctx, classify: answers("sales_pitch") });
  assert.equal((await simulatedLeads(ctx.store)).length, 0);
  assert.equal((await outbox(ctx.store)).length, 0);
});

test("CAP-004 AC-005: an unclear submission, and one the AI could not sort, are added and say so", async () => {
  const ctx = await setupCreatio();
  await send(ctx, "no-request");
  await processPending({ ...ctx, classify: answers("unclear", "unsure") });
  await send(ctx, "new-organisation-new-service");
  await processPending({ ...ctx, classify: down });
  const notes = (await simulatedLeads(ctx.store)).map((l) => l.fields.notes);
  assert.ok(notes.some((n) => n.includes("Kind: unclear.")));
  assert.ok(notes.some((n) => n.includes("Kind: not sorted.")));
});

test("CAP-004 AC-006: three copies make one lead, and the same person the next day is not added again", async () => {
  const ctx = await setupCreatio();
  for (const s of [0, 1, 2]) await send(ctx, "customer-new-service", `2026-01-05T15:00:0${s}Z`);
  await processPending({ ...ctx, classify: answers("new_service"), now: new Date("2026-01-05T15:05:00Z") });
  assert.equal((await simulatedLeads(ctx.store)).length, 1);
  await send(ctx, "customer-new-service", "2026-01-06T15:00:00Z");
  await processPending({ ...ctx, classify: answers("new_service"), now: new Date("2026-01-06T15:05:00Z") });
  assert.equal((await simulatedLeads(ctx.store)).length, 1);
  const messages = await outbox(ctx.store);
  assert.match(messages.at(-1).text, /No new lead added\. Lead Brief already added a lead for this email address on January 5, 2026/);
  assert.doesNotMatch(messages.at(-1).text, /Already in Creatio/);
});

test("CAP-004 AC-007: when Creatio is down the brief still arrives, and the lead is added once when it is back", async () => {
  const ctx = await setupCreatio();
  let up = false;
  const real = ctx.creatio;
  const flaky = { add: (...a) => (up ? real.add(...a) : Promise.reject(new Error("down"))) };
  await send(ctx, "customer-new-service");
  await processPending({ ...ctx, creatio: flaky, classify: answers("new_service"), now: new Date("2026-01-05T15:05:00Z") });
  let messages = await outbox(ctx.store);
  assert.equal(messages.length, 1);
  assert.match(messages[0].text, /Not added to Creatio yet/);
  assert.equal((await simulatedLeads(ctx.store)).length, 0);
  up = true;
  await processPending({ ...ctx, creatio: flaky, classify: answers("new_service"), now: new Date("2026-01-05T15:10:00Z") });
  await processPending({ ...ctx, creatio: flaky, classify: answers("new_service"), now: new Date("2026-01-05T15:15:00Z") });
  assert.equal((await simulatedLeads(ctx.store)).length, 1);
  messages = await outbox(ctx.store);
  assert.equal(messages.length, 2);
  assert.match(messages[1].text, /Creatio update:[\s\S]*Added to Creatio as a lead/);
});

test("after 24 hours without Creatio, Bill is told once to add the lead by hand", async () => {
  const ctx = await setupCreatio();
  const dead = { add: () => Promise.reject(new Error("down")) };
  await send(ctx, "customer-new-service");
  const start = new Date("2026-01-05T15:05:00Z");
  await processPending({ ...ctx, creatio: dead, classify: answers("new_service"), now: start });
  const later = new Date(start.getTime() + KEEP_TRYING_MS + 60_000);
  await processPending({ ...ctx, creatio: dead, classify: answers("new_service"), now: later });
  await processPending({ ...ctx, creatio: dead, classify: answers("new_service"), now: new Date(later.getTime() + 300_000) });
  const messages = await outbox(ctx.store);
  assert.equal(messages.length, 2);
  assert.match(messages[1].text, /Please add this lead by hand/);
});

test("a fault in Slack does not cause a second lead when the brief is sent again", async () => {
  const ctx = await setupCreatio();
  await send(ctx, "customer-new-service");
  let fail = true;
  const post = async (...a) => { if (fail) throw new Error("Slack down"); return ctx.post(...a); };
  await assert.rejects(processPending({ ...ctx, post, classify: answers("new_service"), now: new Date("2026-01-05T15:05:00Z") }));
  fail = false;
  await processPending({ ...ctx, post, classify: answers("new_service"), now: new Date("2026-01-05T15:11:00Z") });
  assert.equal((await simulatedLeads(ctx.store)).length, 1);
  const messages = await outbox(ctx.store);
  assert.equal(messages.length, 1);
  assert.match(messages[0].text, /Added to Creatio as a lead/);
});

test("a submission with neither a name nor an email address is not added", () => {
  assert.equal(decide({ fields: { request: "hello" } }).add, false);
  assert.equal(decide({ fields: { email: "a@b.example" } }).add, true);
});

test("no AI-written text goes to Creatio", () => {
  const f = leadFields({ received_at: "2026-01-05T15:00:00Z", sorted: true, kind: "new_service", relationship: "not known",
    summary: "AI SUMMARY", reason: "AI REASON", research: { points: [{ text: "AI RESEARCH" }] }, fields: { name: "A", email: "a@b.example", request: "Typed." } });
  assert.ok(!JSON.stringify(f).includes("AI "));
});

test("live Creatio signs in with client credentials and adds one lead; it never updates or deletes", async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/connect/token")) return Response.json({ access_token: "tok", expires_in: 3600 });
    return Response.json({ Id: "abc-123" }, { status: 201 });
  };
  const env = { CREATIO_URL: "https://crm.example/", CREATIO_IDENTITY_URL: "https://crm-is.example", CREATIO_CLIENT_ID: "id", CREATIO_CLIENT_SECRET: "s", CREATIO_LEAD_LINK: "https://crm.example/lead/{id}" };
  const creatio = liveCreatio(env, fetchFn);
  const made = await creatio.add({ name: "A", contact: "A", account: "", email: "", phone: "5", country: "United States", notes: "n" });
  await creatio.add({ contact: "B", notes: "n" });
  assert.deepEqual(made, { id: "abc-123", link: "https://crm.example/lead/abc-123", linked: { contactId: null, accountId: null, contact: "none", account: "none" } });
  assert.equal(calls.filter((c) => c.url.endsWith("/connect/token")).length, 1);
  const adds = calls.filter((c) => c.url === "https://crm.example/0/odata/Lead");
  assert.equal(adds.length, 2);
  assert.ok(calls.every((c) => c.init.method === "POST"));
  assert.equal(adds[0].init.headers.authorization, "Bearer tok");
  assert.deepEqual(JSON.parse(adds[0].init.body), { LeadName: "A", Contact: "A", MobilePhone: "5", MUCountryName: "United States", Commentary: "n" });
  assert.throws(() => liveCreatio({}), /missing/);
});

// --- Contact and account links ------------------------------------------------

function fakeApi({ contacts = [], accounts = [] } = {}) {
  const made = [];
  return {
    made,
    async findContacts() { return contacts; },
    async findAccounts() { return accounts; },
    async addAccount(a) { made.push(["account", a]); return "A-new"; },
    async addContact(c) { made.push(["contact", c]); return "C-new"; },
  };
}
const person = { contact: "Pat", account: "Acme", email: "pat@acme.example", phone: "1" };

test("links: nothing in Creatio, so a new account and then a new contact in it", async () => {
  const api = fakeApi();
  const out = await linkRecords(person, api);
  assert.deepEqual(out, { contactId: "C-new", accountId: "A-new", contact: "added", account: "added" });
  assert.deepEqual(api.made.map((m) => m[0]), ["account", "contact"]);
  assert.equal(api.made[1][1].accountId, "A-new");
});

test("links: one contact with the email is used, with its own account, and nothing is added", async () => {
  const api = fakeApi({ contacts: [{ id: "C-1", accountId: "A-1" }], accounts: [{ id: "A-other" }] });
  assert.deepEqual(await linkRecords(person, api), { contactId: "C-1", accountId: "A-1", contact: "found", account: "found" });
  assert.equal(api.made.length, 0);
});

test("links: more than one match is left empty, never guessed", async () => {
  const api = fakeApi({ contacts: [{ id: "C-1" }, { id: "C-2" }], accounts: [{ id: "A-1" }, { id: "A-2" }] });
  assert.deepEqual(await linkRecords(person, api), { contactId: null, accountId: null, contact: "several", account: "several" });
  assert.equal(api.made.length, 0);
});

test("links: no email means no contact; no company means no account", async () => {
  const api = fakeApi();
  assert.deepEqual(await linkRecords({ contact: "Pat", account: "", email: "", phone: "" }, api), { contactId: null, accountId: null, contact: "none", account: "none" });
  assert.equal(api.made.length, 0);
});

test("links: the stand-in finds on the second lead what the first one added", async () => {
  const store = memoryStore();
  const creatio = simulatedCreatio(store);
  const first = await creatio.add(person, { id: "r1" });
  const second = await creatio.add(person, { id: "r2" });
  assert.deepEqual([first.linked.contact, first.linked.account], ["added", "added"]);
  assert.deepEqual([second.linked.contact, second.linked.account], ["found", "found"]);
  assert.equal(second.linked.contactId, first.linked.contactId);
});

test("links: live Creatio is asked exactly, quotes are escaped, and the lead carries both links", async () => {
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const u = String(url);
    if (u.endsWith("/connect/token")) return Response.json({ access_token: "tok", expires_in: 3600 });
    if (u.includes("/odata/Contact?")) return Response.json({ value: [] });
    if (u.includes("/odata/Account?")) return Response.json({ value: [{ Id: "A-1" }] });
    if (u.endsWith("/odata/Contact")) return Response.json({ Id: "C-9" }, { status: 201 });
    if (u.endsWith("/odata/Lead")) return Response.json({ Id: "L-9" }, { status: 201 });
    return new Response("no", { status: 500 });
  };
  const env = { CREATIO_URL: "https://crm.example", CREATIO_IDENTITY_URL: "https://crm-is.example", CREATIO_CLIENT_ID: "id", CREATIO_CLIENT_SECRET: "s" };
  const made = await liveCreatio(env, fetchFn).add({ name: "Pat", contact: "Pat", account: "O'Brien Ltd", email: "pat@acme.example", phone: "", notes: "n" });
  assert.deepEqual(made.linked, { contactId: "C-9", accountId: "A-1", contact: "added", account: "found" });
  const account = new URL(calls.find((c) => c.url.includes("/odata/Account?")).url);
  assert.equal(account.searchParams.get("$filter"), "Name eq 'O''Brien Ltd'");
  assert.deepEqual(JSON.parse(calls.find((c) => c.url.endsWith("/odata/Contact")).init.body), { Name: "Pat", Email: "pat@acme.example", AccountId: "A-1" });
  const lead = JSON.parse(calls.find((c) => c.url.endsWith("/odata/Lead")).init.body);
  assert.equal(lead.QualifiedContactId, "C-9");
  assert.equal(lead.QualifiedAccountId, "A-1");
  assert.ok(!calls.some((c) => ["PATCH", "PUT", "DELETE"].includes(c.init.method)));
});
