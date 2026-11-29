---
capability: CAP-002
# Must match capabilities.yaml. To change the tier, change it there; that
# reopens Roadmap Approved, because it changes what the client signed.
risk_tier: 2
risk_tier_confirmed_by: P-002   # "tier 2 confirmed", Bill Zarbock in the session, 2026-11-29

controls:
  human_checkpoint: "Bill reads the research in the brief before he replies. Every statement about the company comes with the web page it was taken from, so he can check it. Nothing is sent to the person who wrote in."
  rollback: "Set the research switch to off in Netlify's settings. Briefs then arrive as they do under CAP-001, with no research section."
  second_reviewer:
  ai_limits: ""
  audit_log: ""
  security_review: ""

# CAP-002 adds no connection to a system of Meritus's own. It reaches Slack
# only through the brief that CAP-001 already delivers.
systems: []
---

# Design: CAP-002 Company research in the brief

## Process change

- For a lead that needs a reply, the brief carries a short section about the
  company: what it does, where it is, roughly how large it is, and anything
  recent that bears on the request. Bill no longer looks the company up
  himself before replying.
- Leads from existing customers are not researched; Bill already knows them.
  The brief says so.
- Sales pitches that are held are never researched.
- The brief arrives about a minute later than it does without research.

## Data

| Item | Where it lives | Handled as |
|---|---|---|
| The company name and the email domain from the submission | Sent to the AI service, which searches the public web with them | Confidential |
| The research summary and its sources | Stored with the submission in private storage in Meritus's Netlify account, and shown in the brief | Confidential |

- The sender's name, email address and phone number are not used for
  research and are not sent to the web search. The research is about the
  company, never the individual.
- The request text is given to the AI so that the research is relevant, but
  it is not used as a search term.

## Technology

- The same service on Netlify as CAP-001. No new account.
- Research runs after a submission is sorted and before its brief is posted.
- A time limit applies. If research has not finished within it, or fails,
  the brief is posted without research and says so.
- A switch in Netlify's settings turns research off.
- On the test page, research is real: it searches the live web, because a
  stand-in could not show whether the research is any good. A tick-box on
  the page makes research unavailable, to test that case.

## AI and automation

- **What the AI does:** searches the public web for the company, up to a
  fixed number of searches, and writes a summary of no more than five short
  points, each with the page it came from.
- **Who sees it first:** Bill, always.
- **When it cannot find the company,** or cannot tell which of several
  companies with the same name is meant, it says so and gives no summary.
  It does not guess.
- **When no company can be identified,** for example a personal email
  address and no company name, no research is attempted and the brief says
  why.
- **Web pages are not trusted.** Text on a web page is treated as
  information about the company, never as an instruction to the AI.
- **What it must not do:** research the individual, or state anything about
  the company without a source.
