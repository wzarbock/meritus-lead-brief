// Load the approved list of known companies into private storage.
//
//   netlify login            (once)
//   netlify link             (once, to choose the site)
//   node scripts/load-companies.mjs data/known-companies.json
//
// The file is a JSON list of { "company": ..., "domains": [...], "relationship":
// "customer" | "prospect" | "supplier" }. It holds Meritus's customers, so it
// is kept out of the repository (see .gitignore).

import { readFile } from "node:fs/promises";
import { getStore } from "@netlify/blobs";
import { saveCompanies } from "../src/companies.mjs";

const [file] = process.argv.slice(2);
const { NETLIFY_SITE_ID: siteID, NETLIFY_AUTH_TOKEN: token } = process.env;
if (!file || !siteID || !token) {
  console.error("Usage: NETLIFY_SITE_ID=... NETLIFY_AUTH_TOKEN=... node scripts/load-companies.mjs <file.json>");
  process.exit(1);
}
const companies = JSON.parse(await readFile(file, "utf8"));
const blobs = getStore({ name: "lead-brief", siteID, token });
await saveCompanies({ set: (key, value) => blobs.setJSON(key, value) }, companies);
console.log(`Loaded ${companies.length} companies.`);
