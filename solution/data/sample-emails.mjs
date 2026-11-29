// Made-up lead emails in the layout the website sends. The people and
// companies are invented.
const row = (label, value) => `<tr><th>${label}</th><td>${value}</td></tr>`;
const email = (id, at, rows, extra = {}) => ({
  id, internetMessageId: `<${id}@meritususa.example>`,
  subject: "Contact Form Lead from Meritus USA",
  from: { emailAddress: { address: "info@meritususa.com" } },
  receivedDateTime: at,
  body: { content: `\r\n<table></table><table><tbody>${rows.join("")}</tbody></table>` },
  ...extra,
});

export const SAMPLE_EMAILS = {
  usual: email("m1", "2026-01-05T15:00:00Z", [
    row("Name", "Dana Whitlock"), row("Company", "Northfield Instruments"),
    row("Email", "dana.whitlock@northfield-instruments.example"), row("Phone", "201-555-0142"),
    row("Country", "United States"),
    row("Requesta", "We are looking at AI agents.<br />Could you tell us what Meritus offers &amp; what it costs?"),
  ]),
  otherLabels: email("m2", "2026-01-05T15:05:00Z", [
    row("Full name", "Sam Ortega"), row("Company", ""), row("Email", "sam.ortega@gmail.com"),
    row("Phone (Mobile Preferred)", "602-555-0188"), row("Country", "United States"), row("Request", "Please call me."),
  ]),
  noRequest: email("m3", "2026-01-05T15:10:00Z", [
    row("Name", "Lee Park"), row("Company", ""), row("Email", "lee.park@gmail.com"), row("Phone", "602-555-0100"), row("Country", "United States"),
  ]),
  notALead: email("m4", "2026-01-05T15:15:00Z", [row("Name", "Someone")], { subject: "Re: Contact Form Lead from Meritus USA" }),
  wrongSender: email("m5", "2026-01-05T15:20:00Z", [row("Name", "Mallory"), row("Email", "m@evil.example")], {
    from: { emailAddress: { address: "someone@elsewhere.example" } },
  }),
};
