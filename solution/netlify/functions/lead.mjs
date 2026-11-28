// POST /api/lead?key=SECRET
// The website's contact form sends each submission here. The key in the
// address is the secret that shows the request came from the form.

import { context } from "../../src/context.mjs";
import { receive, keyMatches } from "../../src/intake.mjs";

async function body(req) {
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/json")) return req.json();
  return Object.fromEntries(new URLSearchParams(await req.text()));
}

export default async function handler(req) {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const key = new URL(req.url).searchParams.get("key") ?? req.headers.get("x-lead-key") ?? "";
  if (!keyMatches(key, process.env.LEAD_FORM_KEY ?? "")) return new Response("Not found", { status: 404 });
  try {
    const { store, mode } = await context();
    if (mode.form !== "live") return Response.json({ ok: false, error: "The form connection is not switched on." }, { status: 503 });
    const raw = await body(req);
    // Some form tools wrap the fields in "data".
    const result = await receive(raw.data && typeof raw.data === "object" ? raw.data : raw, { store, mode: "live" });
    return Response.json(result.ok ? { ok: true } : { ok: false, error: result.reason }, { status: result.ok ? 200 : 422 });
  } catch (err) {
    console.error("lead:", err.message);
    return Response.json({ ok: false, error: "The submission could not be stored." }, { status: 500 });
  }
}

export const config = { path: "/api/lead" };
