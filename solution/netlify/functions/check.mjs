// Connection checks, for Launch. Each proves one real connection without
// switching the solution to live.
//
// POST /api/check/slack     posts one clearly marked test message to Bill
// POST /api/check/mailbox   signs in to the mailbox and counts recent lead
//                           emails; it stores nothing and changes nothing
// POST /api/check/creatio-fields  signs in to Creatio and lists the lead
//                           record's column names; it reads no lead and adds nothing
// POST /api/check/creatio   adds ONE clearly marked test lead to the real
//                           Creatio, for Bill to inspect and delete
//
// Both need the process key, so only Meritus can run them.

import { keyMatches } from "../../src/intake.mjs";
import { liveSlack } from "../../src/slack.mjs";
import { graphMailbox, isLeadEmail, parseLeadEmail } from "../../src/mailbox.mjs";
import { liveCreatio, leadFields } from "../../src/creatio.mjs";

export default async function handler(req) {
  const expected = process.env.PROCESS_KEY ?? "";
  if (!expected || !keyMatches(req.headers.get("x-process-key") ?? "", expected)) return new Response("Not found", { status: 404 });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const which = new URL(req.url).pathname.split("/").pop();
  try {
    if (which === "slack") {
      const { SLACK_BOT_TOKEN: token, SLACK_CHANNEL: channel } = process.env;
      if (!token || !channel) return Response.json({ ok: false, error: "The Slack token or the member ID is not set." }, { status: 400 });
      const at = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" }).format(new Date());
      await liveSlack(token, channel)(`*Connection check* (TEST)\nThe lead brief can post to you here. Sent ${at} ET. No lead is attached to this message.`);
      return Response.json({ ok: true, posted: true });
    }
    if (which === "mailbox") {
      const messages = await graphMailbox()(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
      const leads = messages.filter(isLeadEmail);
      const readable = leads.filter((m) => {
        const f = parseLeadEmail(m.body?.content ?? "");
        return f.name || f.email;
      });
      // Counts only: no names, addresses or text leave the mailbox through this check.
      // "returned" counts what Microsoft 365 sent back for the lead subject;
      // "lead_emails" counts those that also came from the website's address.
      return Response.json({ ok: true, returned: messages.length, lead_emails: leads.length, readable: readable.length, newest: leads.at(-1)?.receivedDateTime ?? null });
    }
    if (which === "creatio-fields") {
      const columns = await liveCreatio().columns();
      return Response.json({ ok: true, signed_in: true, count: columns.length, columns });
    }
    if (which === "creatio") {
      const fields = leadFields({
        received_at: new Date().toISOString(), sorted: true, kind: "unclear", relationship: "not known",
        fields: { name: "TEST - Meritus Lead Brief", company: "TEST - delete me", email: "test-lead-brief@meritususa.example", phone: "000-000-0000", country: "United States", request: "Connection check. This is not a real lead. Please delete it." },
      });
      const made = await liveCreatio().add(fields);
      return Response.json({ ok: true, added: true, id: made.id, link: made.link, contact: made.linked.contact, account: made.linked.account });
    }
    if (which === "creatio-test-contact") {
      // Bill's test, December 4, 2026: add one contact, Robert Best, then
      // look it up by exact name, to see the search work. With ?lookup=only
      // nothing is added.
      const { check } = liveCreatio();
      const out = { ok: true };
      if (new URL(req.url).searchParams.get("lookup") !== "only") {
        try { out.added = (await check.send("Contact", { Name: "Robert Best", GivenName: "Robert", Surname: "Best" }, "contact")).Id; }
        catch (err) { out.add_error = err.message; }
      }
      try {
        const found = await check.find("Contact", "Name", "Robert Best", "Id,Name,GivenName,Surname,CreatedOn", "contact");
        out.found = found.map((c) => ({ id: c.Id, name: c.Name, first: c.GivenName, last: c.Surname, created: c.CreatedOn }));
      } catch (err) { out.lookup_error = err.message; }
      return Response.json(out);
    }
    if (which === "creatio-test-lead") {
      // Bill's test, December 4, 2026: the same, as a lead. Nothing is
      // linked or added besides the one lead.
      const { check } = liveCreatio();
      const out = { ok: true };
      if (new URL(req.url).searchParams.get("lookup") !== "only") {
        try { out.added = (await check.send("Lead", { LeadName: "Robert Best", Contact: "Robert Best", Commentary: "TEST. Added by Meritus Lead Brief as a connection check. Not a real lead. Please delete it." }, "lead")).Id; }
        catch (err) { out.add_error = err.message; }
      }
      try {
        const found = await check.find("Lead", "LeadName", "Robert Best", "Id,LeadName,Contact,CreatedOn", "lead");
        out.found = found.map((l) => ({ id: l.Id, name: l.LeadName, contact: l.Contact, created: l.CreatedOn }));
      } catch (err) { out.lookup_error = err.message; }
      return Response.json(out);
    }
    if (which === "creatio-lookup") {
      // Read-only: how many contacts and accounts match the test lead's
      // email address and company. Counts only; no record is returned.
      // An email address or company name can be given to count instead.
      const ask = await req.json().catch(() => ({}));
      return Response.json({ ok: true, ...(await liveCreatio().count({ email: ask.email ?? "test-lead-brief@meritususa.example", account: ask.account ?? "TEST - delete me" })) });
    }
    return new Response("Not found", { status: 404 });
  } catch (err) {
    console.error(`check ${which}:`, err.message);
    return Response.json({ ok: false, error: err.message }, { status: 502 });
  }
}

export const config = { path: "/api/check/*" };
