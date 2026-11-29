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

The solution reads lead emails from one Meritus Outlook mailbox. Only the
Microsoft 365 administrator for meritususa.com can grant this. The method
below is Microsoft's current one, "Role Based Access Control for
Applications in Exchange Online"; the commands were checked against
Microsoft's documentation on November 29, 2026. It limits the app to the
one mailbox from the start.

Do **not** add `Mail.Read` under the app's API permissions in Entra. A
permission granted there covers every mailbox in Meritus, whatever is set
below.

1. In the Microsoft Entra admin centre, under App registrations, register a
   new app named "Meritus Lead Brief" (single tenant, no redirect address).
   Note its Application (client) ID and Directory (tenant) ID.
2. Under Enterprise applications, open "Meritus Lead Brief" and note its
   Object ID. This is a different value from the Object ID shown under App
   registrations; Microsoft's commands need this one.
3. In PowerShell, connect to Exchange Online and run, with your own values:

   ```powershell
   Connect-ExchangeOnline
   New-ServicePrincipal -AppId <client ID> -ObjectId <enterprise application object ID> -DisplayName "Meritus Lead Brief"
   New-ManagementScope -Name "Lead mailbox" -RecipientRestrictionFilter "PrimarySmtpAddress -eq '<mailbox address>'"
   New-ManagementRoleAssignment -App <client ID> -Role "Application Mail.Read" -CustomResourceScope "Lead mailbox"
   ```

4. Check it. The first line should show `InScope` as True, the second as False:

   ```powershell
   Test-ServicePrincipalAuthorization -Identity <client ID> -Resource <mailbox address>
   Test-ServicePrincipalAuthorization -Identity <client ID> -Resource <any other Meritus mailbox>
   ```

5. Back in the app registration, under Certificates & secrets, create a
   client secret and copy its Value.
6. In Netlify, add:
   - `MS_TENANT_ID`: the directory (tenant) ID.
   - `MS_CLIENT_ID`: the application (client) ID.
   - `MS_CLIENT_SECRET`: the secret's Value. Mark it as secret.
   - `LEAD_MAILBOX`: the address of the mailbox that receives the leads.

Microsoft says a new permission can take from 30 minutes to 2 hours to take
effect.

## 6. Going live (a Launch decision, not part of Build)

1. In Netlify, set `MAIL_MODE` and `SLACK_MODE` to `live`, and redeploy.
2. Make sure the deploy is the site's published (production) deploy. Netlify
   runs the every-minute and daily jobs only there, not on previews.

Nothing changes on the website. To switch the solution off, set `MAIL_MODE`
back to `simulated` and redeploy, or remove the app's permission in
Microsoft 365. The lead emails keep arriving in the mailbox throughout.
