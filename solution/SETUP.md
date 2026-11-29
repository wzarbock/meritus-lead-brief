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
   simulated until step 5.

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

## 5. Going live (a Launch decision, not part of Build)

1. In Netlify, add `LEAD_FORM_KEY`: a long random value. This is the secret
   in the form's address.
2. In WordPress, edit the contact form so that it also sends each submission
   to `https://<site>/api/lead?key=<LEAD_FORM_KEY>`. Keep its email
   notification as it is.
3. In Netlify, set `FORM_MODE` and `SLACK_MODE` to `live`, and redeploy.
4. Make sure the deploy is the site's published (production) deploy. Netlify
   runs the every-minute and daily jobs only there, not on previews.

To switch it off, remove the address from the form in WordPress. The form's
emails are untouched throughout.
