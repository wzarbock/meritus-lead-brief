// The test page's own endpoints. They exist only while the form connection is
// simulated: once it is live they answer "not found".
//
// GET  /api/test/samples           the sample submissions
// POST /api/test/send              { fields, times, ai_unavailable } -> the messages produced
// POST /api/test/summary           -> the daily summary message, if any

import { context } from "../../src/context.mjs";
import { receive } from "../../src/intake.mjs";
import { processPending, postDailySummary } from "../../src/pipeline.mjs";
import { simulatedSlack, outbox } from "../../src/slack.mjs";
import { SAMPLES } from "../../data/sample-submissions.mjs";

const unavailable = async () => {
  throw new Error("Switched off on the test page.");
};

export default async function handler(req) {
  const ctx = await context();
  if (ctx.mode.form !== "simulated") return new Response("Not found", { status: 404 });
  const action = new URL(req.url).pathname.split("/").pop();
  // The test page never posts to the real Slack, whatever the Slack mode is.
  const post = simulatedSlack(ctx.store);
  const before = (await outbox(ctx.store)).length;

  if (req.method === "GET" && action === "samples") return Response.json({ samples: SAMPLES, ai_ready: Boolean(process.env.ANTHROPIC_API_KEY) });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  if (action === "send") {
    const { fields = {}, times = 1, ai_unavailable = false } = await req.json();
    const now = Date.now();
    for (let i = 0; i < Math.min(Math.max(times, 1), 5); i++) {
      const result = await receive(fields, { store: ctx.store, mode: "simulated", now: new Date(now + i * 1000) });
      if (!result.ok) return Response.json({ ok: false, error: result.reason }, { status: 422 });
    }
    const done = await processPending({
      store: ctx.store, post, mode: "simulated", settle: false, now: new Date(now + 5000),
      classify: ai_unavailable ? unavailable : ctx.classify,
    });
    const messages = (await outbox(ctx.store)).slice(before);
    return Response.json({ ok: true, outcome: done.map((r) => r.status), messages });
  }
  if (action === "summary") {
    const result = await postDailySummary({ store: ctx.store, post, mode: "simulated" });
    return Response.json({ ok: true, ...result, messages: (await outbox(ctx.store)).slice(before) });
  }
  return new Response("Not found", { status: 404 });
}

export const config = { path: "/api/test/*" };
