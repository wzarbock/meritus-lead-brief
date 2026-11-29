// Is the sender from a company Meritus already knows?
//
// The list lives in private storage, never in the repository. In simulated
// mode a made-up list is used so that testing needs no real customer names.

const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com",
  "yahoo.com", "aol.com", "icloud.com", "me.com", "proton.me", "protonmail.com", "gmx.com",
]);

const norm = (s) => (s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export const isFreeMail = (domain) => FREE_MAIL.has(domain);

export function emailDomain(email) {
  const at = (email ?? "").lastIndexOf("@");
  return at < 0 ? "" : email.slice(at + 1).toLowerCase().trim();
}

// Each entry: { company, domains: [...], relationship: "customer" | "prospect" | "supplier" }
export function lookup(fields, companies) {
  const domain = emailDomain(fields.email);
  if (domain && !FREE_MAIL.has(domain)) {
    const byDomain = companies.find((c) =>
      (c.domains ?? []).some((d) => domain === d.toLowerCase() || domain.endsWith("." + d.toLowerCase())),
    );
    if (byDomain) return { known: true, company: byDomain.company, relationship: byDomain.relationship, matched_on: "email address" };
  }
  const name = norm(fields.company);
  if (name) {
    const byName = companies.find((c) => norm(c.company) === name);
    if (byName) return { known: true, company: byName.company, relationship: byName.relationship, matched_on: "company name" };
  }
  return { known: false, company: fields.company || "", relationship: "not known", matched_on: "" };
}

export async function loadCompanies(store) {
  return (await store.get("companies/list")) ?? [];
}

export async function saveCompanies(store, companies) {
  for (const c of companies) {
    if (!c.company || !["customer", "prospect", "supplier"].includes(c.relationship)) {
      throw new Error(`Each company needs a name and a relationship of customer, prospect or supplier: ${JSON.stringify(c)}`);
    }
  }
  await store.set("companies/list", companies);
}
