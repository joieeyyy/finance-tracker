# Finance tracker

Joie's personal expense, income, bills and savings tracker. A single-page app hosted on Vercel, with data in Supabase and screenshot scanning through the Claude API.

## How it fits together

- `index.html` is the whole app (screens, logic, styles).
- `api/config.js` hands the browser the public Supabase settings.
- `api/scan.js` sends screenshots to Claude. Your API key stays on the server.
- `api/icon.js` serves the home screen icon.
- `supabase/schema.sql` creates the one database table, locked so you only see your own data.

## Setup (once)

1. **Supabase.** Create a project. In SQL Editor, run `supabase/schema.sql`.
   In Authentication > Users, add your user (email and password, tick auto confirm).
   In Authentication > Sign In / Providers, turn off "Allow new users to sign up".
2. **Vercel.** Import this repo. In Settings > Environment Variables add:
   - `SUPABASE_URL` from Supabase Project Settings > API
   - `SUPABASE_ANON_KEY` the publishable (anon) key from the same page
   - `ANTHROPIC_API_KEY` from the Claude Console
   - `ALLOWED_EMAIL` your login email
   Then redeploy.
3. **Your data.** Open the site, sign in, tap "Choose backup file" and pick your backup JSON.
4. **iPhone.** Open the site in Safari, tap Share, then Add to Home Screen.

## Updating

Any change pushed to `main` goes live on Vercel in about a minute. Your data lives in Supabase, so code updates never touch it.
