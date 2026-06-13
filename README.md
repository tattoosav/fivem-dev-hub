# FiveM Dev Hub

Static team app for FiveM server development: admin-approved accounts, a Kanban
task board, and a scripts/resources library. Hosted on GitHub Pages, backed by Supabase.

## Setup

1. **Create a Supabase project** at https://supabase.com. Copy the Project URL and
   anon public key (Settings → API). Then in **Authentication → Providers → Email**,
   turn **off** "Confirm email" — this is an invite-by-approval tool, so teammates
   should hit the pending-approval gate immediately after signing up rather than
   waiting on a confirmation email. (If you leave it on, users must click the emailed
   link before the gate appears.)
2. **Run the schema:** open the SQL Editor, paste `supabase/schema.sql`, run it.
3. **Add your keys:** edit `js/config.js` and replace the two placeholders.
4. **Seed the first admin:** sign up once through the app, then in the Supabase SQL
   Editor run:
   ```sql
   update public.profiles set role='admin', status='approved'
   where id = (select id from auth.users where email='YOUR_EMAIL');
   ```
5. **Enable GitHub Pages:** push to GitHub, then Settings → Pages → deploy from the
   `main` branch root.

## Tests

`npm test` (runs `node --test`) — unit tests for pure logic in `js/util.js`.
Manual flows are in `MANUAL-TESTS.md`.
