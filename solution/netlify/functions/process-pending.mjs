// Every five minutes: start the background function that picks up, sorts and
// delivers submissions. Five minutes keeps the solution well inside Netlify's
// free allowance, and a lead still reaches Slack within about seven minutes. Scheduled functions may run for only 30 seconds, so the work
// itself is done there, not here.
//
// Netlify runs scheduled functions only on the published (production) deploy.

import { kick } from "../../src/kick.mjs";

export default async function handler() {
  try {
    await kick(process.env.URL);
  } catch (err) {
    console.error("process-pending:", err.message);
  }
  return new Response("ok");
}

export const config = { schedule: "*/5 * * * *" };
