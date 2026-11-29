// Every minute: start the background function that sorts and delivers
// submissions. Scheduled functions may run for only 30 seconds, so the work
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

export const config = { schedule: "* * * * *" };
