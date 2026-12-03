// What every entry point needs: storage, the modes, the classifier and Slack.

import { modes } from "./config.mjs";
import { defaultStore } from "./store.mjs";
import { defaultClassifier } from "./triage.mjs";
import { defaultSlack, simulatedSlack } from "./slack.mjs";
import { defaultResearcher } from "./research.mjs";
import { defaultMailbox } from "./mailbox.mjs";
import { defaultCreatio, simulatedCreatio } from "./creatio.mjs";
import { loadCompanies, saveCompanies } from "./companies.mjs";
import { SAMPLE_COMPANIES } from "../data/sample-companies.mjs";

export async function context() {
  const store = await defaultStore();
  const mode = modes();
  // Simulated runs use the made-up company list unless a real one is loaded.
  if (mode.mail === "simulated" && !(await loadCompanies(store)).length) await saveCompanies(store, SAMPLE_COMPANIES);
  // A brief is marked SIMULATED unless both connections are live.
  const label = mode.mail === "live" && mode.slack === "live" ? "live" : "simulated";
  return {
    store,
    mode,
    label,
    fetchMessages: defaultMailbox(mode.mail),
    classify: await defaultClassifier(),
    researcher: await defaultResearcher(),
    post: defaultSlack(store, mode.slack),
    // The test page's own outbox: never the real Slack.
    testPost: simulatedSlack(store),
    // A real brief never reports a lead that only the stand-in received: while
    // briefs are live and Creatio is not, the Creatio step is left out.
    creatio: label === "live" && mode.creatio !== "live" ? null : defaultCreatio(store, mode.creatio),
    // The test page's own stand-in: never the real Creatio.
    testCreatio: simulatedCreatio(store),
  };
}
