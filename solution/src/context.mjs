// What every entry point needs: storage, the modes, the classifier and Slack.

import { modes } from "./config.mjs";
import { defaultStore } from "./store.mjs";
import { defaultClassifier } from "./triage.mjs";
import { defaultSlack, simulatedSlack } from "./slack.mjs";
import { defaultResearcher } from "./research.mjs";
import { defaultMailbox } from "./mailbox.mjs";
import { loadCompanies, saveCompanies } from "./companies.mjs";
import { SAMPLE_COMPANIES } from "../data/sample-companies.mjs";

export async function context() {
  const store = await defaultStore();
  const mode = modes();
  // Simulated runs use the made-up company list unless a real one is loaded.
  if (mode.mail === "simulated" && !(await loadCompanies(store)).length) await saveCompanies(store, SAMPLE_COMPANIES);
  return {
    store,
    mode,
    // A brief is marked SIMULATED unless both connections are live.
    label: mode.mail === "live" && mode.slack === "live" ? "live" : "simulated",
    fetchMessages: defaultMailbox(mode.mail),
    classify: await defaultClassifier(),
    researcher: await defaultResearcher(),
    post: defaultSlack(store, mode.slack),
    // The test page's own outbox: never the real Slack.
    testPost: simulatedSlack(store),
  };
}
