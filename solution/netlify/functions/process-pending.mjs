// Every minute: sort and deliver submissions that have settled.

import { context } from "../../src/context.mjs";
import { processPending } from "../../src/pipeline.mjs";

export default async function handler() {
  try {
    const { store, classify, post, label } = await context();
    const done = await processPending({ store, classify, post, mode: label });
    if (done.length) console.log(`process-pending: ${done.length} handled`);
  } catch (err) {
    console.error("process-pending:", err.message);
  }
  return new Response("ok");
}

export const config = { schedule: "* * * * *" };
