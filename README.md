# Crystal People (Lite)

I built Crystal People (Lite) as a small internal tool for monthly performance check-ins across a 20-person team at Crystal Group. Managers can score Output Quality, Attendance, and Teamwork (1–5), see who still needs a review for the month, and get a second pair of eyes before saving. Employees can log in to view their own check-in timeline and a short summary of their last three months.

## Demo logins

All 23 demo accounts (1 admin-manager, 2 managers, and 20 employees) live in `src/lib/users.ts` and use the password `crystal123`. The login screen lists clickable demo accounts so you can sign in with one click.

- **Admin Manager:** `rajesh.kulkarni@crystalgroup.in` / `crystal123`
- **Manager:** `meera.nair@crystalgroup.in` / `crystal123`
- **Manager:** `vikram.joshi@crystalgroup.in` / `crystal123`
- **Sample Employees:** `aarav.sharma@crystalgroup.in`, `ananya.iyer@crystalgroup.in`, `rohan.deshmukh@crystalgroup.in` / `crystal123`

## How to run it locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase and Gemini keys:
   ```bash
   cp .env.example .env.local
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Supabase setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and run `supabase/schema.sql` to create `employees`, `reviews`, and `ai_summaries`.
3. Run `supabase/seed.sql` in the SQL Editor. It inserts the 3 managers, 20 employees, and 3 months of review history relative to the current date, leaving 6 employees unreviewed for the current month.
4. Copy your **Project URL**, **anon public key**, and **service_role secret key** from **Project Settings -> API** into `.env.local`.

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add the four environment variables from `.env.example` in Vercel's **Environment Variables** settings (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`).
4. Deploy. `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` are only read inside server components and `/api/*` route handlers, so they never reach the browser.

## Schema overview

- `employees`: `id` (uuid pk), `name`, `email` (unique), `role` (`admin-manager`, `manager`, `employee`), `department`.
- `reviews`: `id` (uuid pk), `employee_id`, `reviewer_id`, `month` (date, always stored as the first day of the month), `output_quality` (1–5), `attendance` (1–5), `teamwork` (1–5), `comment`, `ai_flag` (jsonb nullable), `created_at`. Has `UNIQUE (employee_id, month)` and `CHECK` constraints for 1–5.
- `ai_summaries`: `employee_id`, `last_review_id`, `summary`, `actions` (jsonb), `created_at`, keyed by `(employee_id, last_review_id)` to cache employee trend summaries.

## AI features (and why I chose them)

All AI calls go through `src/lib/gemini.ts` on the server using Google Gemini Flash (`gemini-3.5-flash-lite`), with an 8-second timeout, strict JSON parsing, markdown-fence stripping, a single retry on parse failure, and a graceful fallback if the API fails or hits free-tier limits.

- **Consistency check (`/api/ai/consistency`):** Before saving a review, the server checks if the 1–5 scores match the written comment. If a manager gives 5/5/5 while writing about lateness or missed deadlines, the UI warns them with **Edit review** or **Submit anyway** and stores any flag in `reviews.ai_flag`.
- **Feedback helper (`/api/ai/rewrite`):** On demand, offers a clearer, more specific rewrite for short or vague comments. The manager has to click **Use suggestion** to apply it—it never overwrites their text automatically.
- **Cached trend summary (`/api/ai/summary`):** Summarises an employee's last 3 months in plain English with 2–3 concrete next steps. Results are cached in `ai_summaries` keyed by `(employee_id, last_review_id)` so reloads do not re-call Gemini.
- **HR question box (`/api/ai/hr-query`):** Maps a manager's question to one of four predefined safe queries (`unreviewed_this_month`, `lowest_scorers_this_month`, `team_average_by_dimension`, `improving_vs_declining`) instead of generating raw SQL.

## Known limitations

- **Demo auth:** Users and passwords are hardcoded in `src/lib/users.ts` and stored in an `httpOnly` cookie rather than real Supabase Auth.
- **Single-tenant team:** Assumes one 20-person team where any manager can review any employee.
- **No edit/delete UI:** Reviews are append-only per `(employee_id, month)` in the UI.

## What I would improve with more time

- Replace hardcoded users with **Supabase Auth** and enforce **Row Level Security (RLS)** directly in Postgres.
- Add **trend charts** on the employee and manager views to visualize score movement over time.
- Build a small **prompt evaluation set** to test consistency-check accuracy on edge cases.
- Add an **audit log** for submitted reviews and overridden AI warnings, plus **rate limiting** on the `/api/ai/*` routes.
