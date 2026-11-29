import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "../src/store.mjs";
import { receive } from "../src/intake.mjs";
import { saveCompanies } from "../src/companies.mjs";
import { processPending } from "../src/pipeline.mjs";
import { simulatedSlack, outbox } from "../src/slack.mjs";
import { researchPlan, research, checkPoints, anthropicResearcher } from "../src/research.mjs";
import { SAMPLE_COMPANIES } from "../data/sample-companies.mjs";
import { SAMPLES } from "../data/sample-submissions.mjs";

const answers = (kind) => async () => ({ kind, certainty: "clear", summary: "Wants something.", reason: "Because." });
const found = async () => ({
  found: true, sources_confirmed: true,
  points: [{ text: "Runs 30 schools in two counties.", source: "https://tricountyschools.example/about", host: "tricountyschools.example" }],
});

async function setup() {
  const store = memoryStore();
  await saveCompanies(store, SAMPLE_COMPANIES);
  const post = simulatedSlack(store);
  return { store, post, testPost: post, mode: "simulated", settle: false };
}
const send = (ctx, fields, test = null) => receive(fields, { store: ctx.store, mode: "simulated", now: new Date("2026-01-05T15:00:00Z"), test });
const rec = (fields, relationship = "not known") => ({ relationship, fields: { name: "", company: "", email: "", phone: "", country: "", request: "x", ...fields } });

test("AC-001: a lead from an unknown organisation is briefed with sourced research", async () => {
  const ctx = await setup();
  await send(ctx, SAMPLES["new-organisation-new-service"].fields);
  await processPending({ ...ctx, classify: answers("new_service"), researcher: found });
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /\*About the company\*\n• Runs 30 schools in two counties\. \(<https:\/\/tricountyschools\.example\/about\|tricountyschools\.example>\)/);
  assert.match(msg.text, /may be wrong; follow the sources/);
});

test("AC-003: an existing customer is not researched, and the brief says so", async () => {
  const ctx = await setup();
  await send(ctx, SAMPLES["customer-new-service"].fields);
  await processPending({ ...ctx, classify: answers("new_service"), researcher: async () => { throw new Error("must not be called"); } });
  assert.match((await outbox(ctx.store))[0].text, /Not researched: existing customer\./);
});

test("AC-004: a held sales pitch is not researched", async () => {
  const ctx = await setup();
  await send(ctx, SAMPLES["sales-pitch"].fields);
  let called = false;
  await processPending({ ...ctx, classify: answers("sales_pitch"), researcher: async () => { called = true; } });
  assert.equal(called, false);
  assert.equal((await outbox(ctx.store)).length, 0);
});

test("AC-005: a personal email address and no company cannot be researched", () => {
  const plan = researchPlan(rec({ email: "someone@gmail.com" }), {});
  assert.deepEqual(plan, { go: false, status: "skipped", reason: "Not researched: no company could be identified." });
  assert.equal(researchPlan(rec({ email: "someone@gmail.com", company: "Acme" }), {}).domain, "");
});

test("AC-006: when nothing reliable is found the brief says so and describes no company", async () => {
  const ctx = await setup();
  await send(ctx, { name: "A", company: "Zzyzx Holdings", email: "a@zzyzx-holdings.example", requesta: "Please tell me about your services." });
  await processPending({ ...ctx, classify: answers("new_service"), researcher: async () => ({ found: false, points: [], note: "No company of that name could be found." }) });
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /\*About the company\*\n_No company of that name could be found\._/);
  assert.ok(!msg.text.includes("follow the sources"));
});

test("AC-007: when research fails the brief still arrives, sorted, and says research was not available", async () => {
  const ctx = await setup();
  await send(ctx, SAMPLES["new-organisation-new-service"].fields);
  await processPending({ ...ctx, classify: answers("new_service"), researcher: async () => { throw new Error("down"); } });
  const [msg] = await outbox(ctx.store);
  assert.match(msg.text, /Website lead: new service or capability/);
  assert.match(msg.text, /Research was not available for this lead\./);
});

test("the test page's 'research unavailable' tick-box has the same effect", async () => {
  const ctx = await setup();
  await send(ctx, SAMPLES["new-organisation-new-service"].fields, { batch: "b1", research_unavailable: true });
  await processPending({ ...ctx, settle: true, classify: answers("new_service"), researcher: found });
  assert.match((await outbox(ctx.store))[0].text, /Research was not available/);
});

test("research that runs out of time is reported as not available", async () => {
  const slow = () => new Promise((resolve) => setTimeout(() => resolve({ found: true, points: [] }), 200));
  const result = await research(rec({ company: "Acme", email: "a@acme.example" }), slow, { env: {}, limitMs: 20 });
  assert.equal(result.status, "unavailable");
});

test("the switch turns research off", () => {
  assert.equal(researchPlan(rec({ company: "Acme" }), { RESEARCH: "off" }).reason, "Research is switched off.");
});

test("AC-008: the sender's name, email address and phone are not given to the research", async () => {
  let given;
  await research(rec({ name: "Pat Example", company: "Acme", email: "pat.example@acme.example", phone: "201-555-0100" }), async (input) => { given = input; return { found: false, points: [], note: "" }; }, { env: {} });
  assert.deepEqual(Object.keys(given).sort(), ["company", "domain", "request"]);
  assert.equal(given.domain, "acme.example");
  assert.ok(!JSON.stringify(given).includes("Pat"));
});

test("a point without a real source, or with one the search did not return, is dropped", () => {
  const answer = { points: [
    { text: "Good.", source: "https://www.acme.example/about" },
    { text: "No source.", source: "" },
    { text: "Made up.", source: "https://elsewhere.example/x" },
    { text: "Not a web address.", source: "javascript:alert(1)" },
  ] };
  assert.deepEqual(checkPoints(answer, new Set(["acme.example"])).map((p) => p.text), ["Good."]);
  assert.deepEqual(checkPoints(answer, new Set()).map((p) => p.text), ["Good.", "Made up."]);
});

test("the live researcher reads the answer, keeps only sourced points, and continues a paused search", async () => {
  const calls = [];
  const client = { messages: { create: async (params) => {
    calls.push(params);
    if (calls.length === 1) return { stop_reason: "pause_turn", content: [{ type: "web_search_tool_result", content: [{ type: "web_search_result", url: "https://acme.example/about" }] }] };
    return { stop_reason: "end_turn", content: [{ type: "text", text: 'Here: {"found": true, "points": [{"text": "Makes anvils.", "source": "https://acme.example/about"}, {"text": "Invented.", "source": "https://other.example/"}], "note": ""}' }] };
  } } };
  const result = await anthropicResearcher(client, "model-x")({ company: "Acme", domain: "acme.example", request: "Hello" });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].tools[0].type, "web_search_20260209");
  assert.equal(calls[1].messages.at(-1).role, "assistant");
  assert.deepEqual(result.points.map((p) => p.text), ["Makes anvils."]);
  assert.ok(result.found && result.sources_confirmed);
});
