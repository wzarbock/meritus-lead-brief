# Setting up the lead brief

These are the steps only Meritus can take, because they use Meritus's own
accounts. Do them once. Nothing here is needed to run the tests or the local
test page.

Never paste a key, token or password into a chat, an email or this
repository. Each one goes straight into Netlify's settings.

## 1. Netlify (needed for acceptance testing)

1. Create a Netlify account owned by Meritus, and a new site from the
   `meritus-lead-brief` repository on GitHub.
2. Set the base directory to `solution`.
3. Under Site configuration, Environment variables, add:
   - `ANTHROPIC_API_KEY`: the key from step 2 below.
   - `PROCESS_KEY`: a long random value you make up. It stops strangers
     from starting the solution's background work.
4. Deploy. The test page is the site's home page. Both connections are
   simulated until step 6.

To turn company research off at any time, add `RESEARCH` with the value
`off` and redeploy.

## 2. The AI service (needed for acceptance testing)

1. Create an account at the Anthropic Console in Meritus's name, under the
   commercial terms.
2. Create an API key named "lead-brief" and put it in Netlify as
   `ANTHROPIC_API_KEY`.
3. Set a monthly spend limit. A few dollars is enough at three submissions a
   month.

The model used is `claude-opus-5-5`. To use a cheaper one, set
`LEAD_BRIEF_MODEL` in Netlify, for example to `claude-haiku-5-5`.

## 3. The Slack app (needed to go live)

1. At api.slack.com/apps, create an app named "Meritus Lead Brief" in the
   Meritus workspace.
2. Under OAuth & Permissions, add the bot scope `chat:write`, then install
   the app to the workspace.
3. Put the Bot User OAuth Token in Netlify as `SLACK_BOT_TOKEN`.
4. Put Bill's Slack member ID in Netlify as `SLACK_CHANNEL`. It is under his
   Slack profile, More, Copy member ID.

## 4. The list of known companies (needed to go live)

1. Save the approved list as `solution/data/known-companies.json`. This file
   is ignored by Git and must not be committed.
2. Load it into the site's private storage:

   ```bash
   NETLIFY_SITE_ID=... NETLIFY_AUTH_TOKEN=... node scripts/load-companies.mjs data/known-companies.json
   ```

## 5. Permission to read the Meritus mailbox (needed to go live)

The solution reads lead emails from the Meritus Outlook mailbox. Only the
Microsoft 365 administrator for meritususa.com can grant this. The menu names
below are from memory and may differ slightly in the admin centre.

1. In the Microsoft Entra admin centre, under App registrations, register a
   new app named "Meritus Lead Brief".
2. Under API permissions, add the Microsoft Graph **application** permission
   `Mail.Read`, and grant admin consent.
3. Limit the app to the one mailbox that receives the leads. Without this
   step the app could read every mailbox in Meritus. This is done with an
   application access policy in Exchange Online; ask for the exact commands
   when you reach this step.
4. Under Certificates & secrets, create a client secret.
5. In Netlify, add:
   - `MS_TENANT_ID`: the directory (tenant) ID of the app.
   - `MS_CLIENT_ID`: the application (client) ID.
   - `MS_CLIENT_SECRET`: the secret from step 4. Mark it as secret.
   - `LEAD_MAILBOX`: the address of the mailbox that receives the leads.

## 6. Going live (a Launch decision, not part of Build)

1. In Netlify, set `MAIL_MODE` and `SLACK_MODE` to `live`, and redeploy.
2. Make sure the deploy is the site's published (production) deploy. Netlify
   runs the every-minute and daily jobs only there, not on previews.

Nothing changes on the website. To switch the solution off, set `MAIL_MODE`
back to `simulated` and redeploy, or remove the app's permission in
Microsoft 365. The lead emails keep arriving in the mailbox throughout.
