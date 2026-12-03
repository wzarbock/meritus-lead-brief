// POST /api/process
// Picks up new lead emails, then sorts, researches and delivers whatever is waiting. It runs as a background
// function, because research can take longer than an ordinary function is
// allowed: the caller gets an immediate answer and the work carries on.
//
// It only ever handles submissions already stored, so calling it does
// nothing harmful; the key keeps strangers from running up AI costs.

import { context } from "../../src/context.mjs";
import { processPending } from "../../src/pipeline.mjs";
import { keyMatches } from "../../src/intake.mjs";
import { pickUpMail } from "../../src/mailbox.mjs";

export async function run() {
  const { store, classify, researcher, post, testPost, creatio, testCreatio, label, mode, fetchMessages } = await context();
  // First pick up any new lead emails; a mailbox fault must not stop what is
  // already waiting from being delivered.
  try {
    const taken = await pickUpMail({ store, fetchMessages, mode: mode.mail });
    if (taken) console.log(`process: ${taken} picked up from the mailbox`);
  } catch (err) {
    console.error("process: mailbox:", err.message);
  }
  return processPending({ store, classify, researcher, post, testPost, creatio, testCreatio, mode: label });
}

export default async function handler(req) {
  const expected = process.env.PROCESS_KEY ?? "";
  if (expected && !keyMatches(req.headers.get("x-process-key") ?? "", expected)) return new Response("Not found", { status: 404 });
  try {
    const done = await run();
    if (done.length) console.log(`process: ${done.length} handled`);
  } catch (err) {
    // Reported, not thrown: a thrown error would make Netlify run it again.
    console.error("process:", err.message);
  }
  return new Response("ok");
}

export const config = { background: true, path: "/api/process" };
