// POST /api/admin/companies   replace the list of known companies
// GET  /api/admin/companies   show the list now in storage
//
// The list is Meritus's own customer information, so both need the process
// key. The body of a POST is a JSON list of
//   { "company": ..., "domains": [...], "relationship": "customer" | "prospect" | "supplier" }
// and replaces the whole list; nothing is merged.

import { keyMatches } from "../../src/intake.mjs";
import { defaultStore } from "../../src/store.mjs";
import { loadCompanies, saveCompanies } from "../../src/companies.mjs";

export default async function handler(req) {
  const expected = process.env.PROCESS_KEY ?? "";
  if (!expected || !keyMatches(req.headers.get("x-process-key") ?? "", expected)) return new Response("Not found", { status: 404 });
  const store = await defaultStore();
  try {
    if (req.method === "POST") {
      const companies = await req.json();
      if (!Array.isArray(companies)) return Response.json({ ok: false, error: "Send a list of companies." }, { status: 422 });
      await saveCompanies(store, companies);
    } else if (req.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }
    const now = await loadCompanies(store);
    return Response.json({ ok: true, count: now.length, companies: now });
  } catch (err) {
    console.error("admin companies:", err.message);
    return Response.json({ ok: false, error: err.message }, { status: 422 });
  }
}

export const config = { path: "/api/admin/companies" };
