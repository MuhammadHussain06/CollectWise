# CollectWise

A simple app for rubbish collection at Block 2, Desa Mentari PPR. Available in English and Bahasa Melayu.

- **Collectors** tap each floor on their phone once it is collected.
- **The JMB** sees which floors are done, manages the collection schedule and handles missed collection reports.
- **Residents** need no app. They get an SMS in Malay and English before their floor is collected and again once it is collected, and reply to it if their floor was missed.

MPU 3422 community project, Tutorial 18, Group 2. Database design based on the original Oracle APEX version by Jun Hong.

## Using the app

Open the app link on a phone or computer.

| You are | Go to | What you do |
|---|---|---|
| A collector | **I am a collector** | Enter the collector PIN once, tap your name, then tap each floor after collecting it. Tapped the wrong floor? Press **Undo** within 10 seconds. |
| From the JMB | **I am from the JMB** | Sign in with the dashboard password. See today's floors, undo a wrong check-in, resolve reports, add or cancel collections, add or edit residents and collectors, send an SMS, switch automatic SMS on or off. |
| A resident | Nothing to open | Wait for the SMS. Reply to it if your floor was missed. |

To add the app to a phone's home screen: open the link in Chrome (Android) or Safari (iPhone), then choose **Add to Home Screen**.

The **EN / BM** button at the top right switches language.

## Running it on your computer

You need: a computer with internet, and the two Supabase values from the project lead.

1. **Install Node.js.** Download the LTS version from https://nodejs.org and install it.
   Check it worked: open a terminal and run `node -v`. It should show `v20` or higher.

2. **Get the code.**
   ```
   git clone https://github.com/MuhammadHussain06/collectwise.git
   cd collectwise
   ```

3. **Install the app's packages.**
   ```
   npm install
   ```

4. **Create your settings file.** Make a copy of `.env.example` called `.env.local`:
   ```
   cp .env.example .env.local        # Mac / Linux
   copy .env.example .env.local      # Windows
   ```

5. **Fill in `.env.local`.** Only the first four are needed to open the app:

   | Setting | What to put |
   |---|---|
   | `SUPABASE_URL` | From the project lead (Supabase → Project Settings → API) |
   | `SUPABASE_SERVICE_ROLE_KEY` | From the project lead. Secret: never share it in group chats or commit it |
   | `DASHBOARD_PASSWORD` | Any password, for signing in to the JMB dashboard |
   | `COLLECTOR_PIN` | Any number, e.g. 6 digits, that collectors enter once per phone |
   | `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID` | Only for sending SMS (see below) |
   | `TEXTBEE_WEBHOOK_SECRET` | Only for SMS replies. Any random text, 20+ characters |
   | `CRON_SECRET` | Only for automatic reminders. Any random text |

6. **Start the app.**
   ```
   npm run dev
   ```
   Then open http://localhost:3000 in your browser. Press `Ctrl + C` in the terminal to stop it.

**If something goes wrong**

- *"This page could not be loaded"*: `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is missing or wrong. Fix `.env.local` and restart with `npm run dev`.
- *"Port 3000 is in use"*: another copy is running. Close it, or open the address the terminal shows instead.
- *No floors on the check-in page*: no collections are scheduled for today. Add some in the JMB dashboard.

## Setting up the database

Only needed once, for a new Supabase project. In Supabase, open **SQL Editor** and run these files from the `supabase` folder, in this order:

1. `schema.sql`: tables and functions
2. `seed.sql`: roles and default settings
3. `data.sql`: demo floors, users and reports

Updating an existing database instead? Run each file in `supabase/upgrades` that it has not had yet, oldest first. Never rerun `schema.sql` on a database that has data.

Optional, for developers with Docker: `npx supabase start`, then run the three files with `psql` against the `DB_URL` from `npx supabase status -o env`, and use its `API_URL` and `SERVICE_ROLE_KEY` in `.env.local`.

## Putting it online (Vercel)

1. On https://vercel.com, choose **Add New → Project** and import this GitHub repository.
2. Under **Environment Variables**, add every setting from the table above with its real value.
3. Click **Deploy**. Every push to `main` deploys again automatically.

**Automatic reminders.** Vercel's free plan only runs scheduled jobs once a day, so use a free scheduler such as https://cron-job.org:

- URL: `https://<your-app>.vercel.app/api/cron/alerts`
- Every 10 minutes
- Header: `Authorization: Bearer <your CRON_SECRET>`

The same job also sends the "floor collected" SMS if one was missed after a check-in. Under **Automatic SMS** on the dashboard, the JMB can switch either message off and set how many minutes before collection the reminder goes out (default 60).

## SMS (textbee)

1. Create an account at https://textbee.dev and install the textbee app on an Android phone with a SIM.
2. In the textbee app, turn on **Receive SMS**. In the phone's settings, set textbee's battery use to **Unrestricted**.
3. In the textbee dashboard, create an API key and copy the device ID into `TEXTBEE_API_KEY` and `TEXTBEE_DEVICE_ID`.
4. Test sending: `npm run sms:test -- 0123456789` (use your own number).
5. For replies, add a webhook in the textbee dashboard:
   - URL: `https://<your-app>.vercel.app/api/sms/incoming`
   - Event: `MESSAGE_RECEIVED`
   - Signing secret: the same text as `TEXTBEE_WEBHOOK_SECRET`

The free plan allows 50 SMS a day and 300 a month. Replies count too. Keep the phone charged and online during collection times.

## Tests

| Command | Checks |
|---|---|
| `npm run lint` | Code style |
| `npm run typecheck` | Types |
| `npm run test:unit` | Logic: SMS, phone numbers, login, error messages, alerts, dashboard actions |
| `npm run test:integration` | The SMS reply endpoint, and the database (needs `DATABASE_URL` to an empty test Postgres; it wipes it) |
| `npm run test:e2e` | The real app in a browser, against a local Supabase (run `npm run build` first) |

GitHub runs all of them on every pull request. Screenshots of every screen are saved with each run.

## Project layout

```
app/
  page.tsx            home page
  checkin/            collector check-in
  dashboard/          JMB dashboard
  actions.ts          all database reads and writes (server only)
  form-actions.ts     user-friendly error handling for forms
  api/cron/alerts/    automatic reminder and collected SMS
  api/sms/incoming/   SMS replies → missed collection reports
lib/
  i18n.ts             English and Malay text
supabase/
  schema.sql  seed.sql  data.sql  upgrades/
e2e/  tests/          tests
```

## Security and privacy

- The database is only reached from the server. Row level security blocks all other access.
- Keys live in `.env.local` and Vercel, never in this repository. This repository is public.
- The dashboard password and collector PIN are checked on the server, and repeated wrong attempts are slowed down.
- Residents' phone numbers are used only for collection SMS and are to be deleted after the pilot.
