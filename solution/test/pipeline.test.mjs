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
