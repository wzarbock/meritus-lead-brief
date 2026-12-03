// The test page's own endpoints. They exist only while the mailbox connection is
// simulated: once it is live they answer "not found".
//
// GET  /api/test/samples             the sample submissions
// POST /api/test/send                { fields, times, ai_unavailable, research_unavailable, creatio_unavailable, later_day } -> { batch }
// POST /api/test/retry               { batch } -> makes Creatio available again for that test and runs the check
// GET  /api/test/result?batch=...    what that batch has produced so far
// POST /api/test/summary             -> the daily summary of held test pitches, if any
//
// Sending only stores the submission and starts the background function; the
// page then asks for the result until it is ready. Nothing sent from here
// reaches the real Slack.

import { randomUUID } from "node:crypto";
import { context } from "../../src/context.mjs";
import { receive } from "../../src/intake.mjs";
import { postDailySummary } from "../../src/pipeline.mjs";
import { outbox } from "../../src/slack.mjs";
import { simulatedLeads } from "../../src/creatio.mjs";
import { kick } from "../../src/kick.mjs";
import { SAMPLES } from "../../data/sample-submissions.mjs";

export default async function handler(req) {
  const ctx = await context();
  if (ctx.mode.mail !== "simulated") return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const action = url.pathname.split("/").pop();

  if (req.method === "GET" && action === "samples") {
    return Response.json({ samples: SAMPLES, ai_ready: Boolean(process.env.ANTHROPIC_API_KEY), research_on: process.env.RESEARCH !== "off" });
  }

  if (req.method === "GET" && action === "result") {
    const batch = url.searchParams.get("batch") ?? "";
    const keys = await ctx.store.list("submission/");
    const records = (await Promise.all(keys.map((k) => ctx.store.get(k)))).filter((r) => r?.test?.batch === batch);
    if (!records.length) return Response.json({ ok: false, error: "That test was not found." }, { status: 404 });
    const waiting = records.some((r) => r.status === "pending" || r.status === "working");
    const since = records.map((r) => r.received_at).sort()[0];
    const ids = records.map((r) => r.id);
    const messages = waiting ? [] : (await outbox(ctx.store)).filter((m) => ids.includes(m.about));
    const leads = waiting ? [] : (await simulatedLeads(ctx.store)).filter((l) => ids.includes(l.record));
    return Response.json({
      ok: true,
      done: !waiting,
      outcome: records.filter((r) => r.status !== "repeat").map((r) => r.status),
      // True when everything sent was a repeat of something delivered earlier.
      repeat_of_earlier: records.every((r) => r.status === "repeat"),
      messages,
      // What the stand-in for Creatio received: the lead that would be added.
      leads: leads.map((l) => ({ ...l.fields, linked: l.linked ?? null })),
      creatio: records.filter((r) => r.creatio).map((r) => r.creatio.status),
    });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  if (action === "send") {
    const { fields = {}, times = 1, ai_unavailable = false, research_unavailable = false, creatio_unavailable = false, later_day = false } = await req.json();
    const batch = randomUUID();
    const test = { batch, ai_unavailable: Boolean(ai_unavailable), research_unavailable: Boolean(research_unavailable), creatio_unavailable: Boolean(creatio_unavailable), month_later: Number(later_day) > 30 };
    // "A later day": stamped ahead, so it is not combined as a repeat. More
    // than 30 days ahead also puts it past the "same person" check.
    const now = Date.now() + (Number(later_day) || 0) * 24 * 60 * 60 * 1000;
    for (let i = 0; i < Math.min(Math.max(times, 1), 5); i++) {
      const result = await receive(fields, { store: ctx.store, mode: "simulated", now: new Date(now + i), test });
      if (!result.ok) return Response.json({ ok: false, error: result.reason }, { status: 422 });
    }
    await kick(url.origin);
    return Response.json({ ok: true, batch });
  }

  if (action === "retry") {
    const { batch = "" } = await req.json();
    const keys = await ctx.store.list("submission/");
    for (const k of keys) {
      const r = await ctx.store.get(k);
      if (r?.test?.batch === batch) await ctx.store.set(k, { ...r, test: { ...r.test, creatio_unavailable: false } });
    }
    await kick(url.origin);
    return Response.json({ ok: true, batch });
  }

  if (action === "summary") {
    const before = (await outbox(ctx.store)).length;
    const result = await postDailySummary({ store: ctx.store, post: ctx.testPost, mode: "simulated", test: true });
    return Response.json({ ok: true, ...result, messages: (await outbox(ctx.store)).slice(before) });
  }
  return new Response("Not found", { status: 404 });
}

export const config = { path: "/api/test/*" };
