---
capability: CAP-001
# Must match capabilities.yaml. To change the tier, change it there; that
# reopens Roadmap Approved, because it changes what the client signed.
risk_tier: 2
risk_tier_confirmed_by: P-002   # "tier 2 confirmed", Bill Zarbock in the session, 2026-11-28

controls:
  human_checkpoint: "Bill reads every brief and the daily summary of pitches. The solution sends nothing to the person who wrote in; every reply is written and sent by Bill."
  rollback: "Remove the 'send to the solution' setting from the website form. The form's emails are untouched throughout, so leads keep arriving by email as they do today."
  second_reviewer:
  ai_limits: ""
  audit_log: ""
  security_review: ""

systems:
  - name: Website contact form
    access: read
  - name: Slack
    access: write
---

# Design: CAP-001 Sort each submission and deliver a brief

## Process change

- Bill reads website leads in his Slack direct messages, not in email. A
  submission that needs a reply arrives as a brief within minutes.
- Bill stops reading sales pitches one by one. Once a day he sees one line,
  such as "3 pitches held today", with the senders' names, and can open any
  of them if he doubts the call.
- The form's emails keep arriving. They are the fallback if the solution is
  down, and Bill does not need to read them otherwise.
- Bill still writes and sends every reply himself.

## Data

| Item | Where it lives | Handled as |
|---|---|---|
| A submission: name, company, email, phone, country, request | Sent by the website form. A copy is kept in private storage in Meritus's Netlify account. | Confidential; personal data |
| The list of known companies: name, email domain, and whether customer, prospect or supplier | Private storage in Meritus's Netlify account, loaded from the list Bill approved in Discover. Bill is the owner of the list. | Confidential |
| The brief | Slack, in Bill's direct messages | Confidential; personal data |
| Passwords and keys for Slack and the AI service | Netlify's settings. Never in the repository. | Restricted |

Open questions:

- How long submissions are kept. Proposed: 12 months, then deleted.
- Who updates the list of known companies when Meritus wins a customer.
  Proposed: Bill tells an agent, who updates the list; a later capability
  could let him do it from Slack.

## Technology

- **Where it runs:** a small service in a Netlify account owned by Meritus.
- **Receiving:** the website's contact form is set to send each submission
  to the service's address as well as by email. The address carries a secret
  so that only the form can use it. That the form can do both at once has
  not been checked; it is confirmed when the setting is made.
- **Repeats:** submissions from the same sender with the same request within
  ten minutes are combined into one.
- **Known companies:** the sender's email domain and company name are looked
  up in the list. Free email domains such as gmail.com are never treated as
  a company.
- **Slack:** a Slack app owned by Meritus posts the brief to Bill's direct
  messages.
- **Daily summary:** a scheduled job posts one line listing the day's held
  pitches. On a day with none, it posts nothing.
- **Simulated mode:** each connection has a stand-in. Sample submissions
  stand in for the form, and a preview page stands in for Slack. Every brief
  says which mode produced it. Building and testing touch neither the live
  form nor Bill's real direct messages.
- **Accounts, all owned by Meritus:** Netlify, the Slack app, the AI service.

## AI and automation

- **Sorting:** an AI model reads the submission and assigns one kind: new
  service or capability, how-to question, sales pitch, or unclear. It also
  notes anything Bill should check, such as a test marker, a missing request
  or a phone number that cannot be real.
- **Writing:** the same model writes the brief in a fixed layout.
- **Who sees it first:** Bill, always. The AI's output goes only to Bill.
- **When unsure:** it says "unclear" and delivers the brief. It never holds
  back a submission it is unsure about; only clear sales pitches are held.
- **When the AI service is unavailable:** the submission is delivered to
  Slack as received, marked "not sorted".
- **What is sent to the AI service:** the submission's fields. The list of
  known companies is not sent; the lookup happens in the service itself.
