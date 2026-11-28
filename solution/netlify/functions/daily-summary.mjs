// Once a day, at 22:00 UTC (late afternoon in New Jersey): one line listing
// the day's held sales pitches. Nothing is posted on a day with none.

import { context } from "../../src/context.mjs";
import { postDailySummary } from "../../src/pipeline.mjs";

export default async function handler() {
  try {
    const { store, post, label } = await context();
    const result = await postDailySummary({ store, post, mode: label });
    console.log(`daily-summary: ${result.held} held`);
  } catch (err) {
    console.error("daily-summary:", err.message);
  }
  return new Response("ok");
}

export const config = { schedule: "0 22 * * *" };
