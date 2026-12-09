# Crystal People (Lite) — Technical Documentation

## 1. Project Overview and Purpose

**Crystal People (Lite)** is an internal monthly performance check-in web application built for a 20-employee team at Crystal Group. It supports two primary user experiences—**Manager** (including `admin-manager` and `manager` accounts) and **Employee**—with persistent storage in Supabase Postgres and server-side Google Gemini AI assistance.

Managers can track who has been reviewed for any given month, inspect an employee's past review history, submit 1–5 ratings across Output Quality, Attendance, and Teamwork alongside written feedback, and query team status in plain English. Employees can sign in to view only their own monthly score breakdown, trend chart, AI-generated 3-month summary, and chronological feedback timeline.

---

## 2. Technology Stack and Architecture

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js 15 (App Router, TypeScript) | Server-guarded pages, SSR redirects, and API route handlers |
| UI & Styling | React 19, Tailwind CSS v4, CSS Variables | White/light-gray/violet/blue SaaS theme (`src/app/globals.css`) |
| Icons & Motion | `lucide-react`, `framer-motion` | Consistent iconography and reduced-motion-aware transitions |
| Charts & Toasts | `recharts`, `sonner` | Lazy-loaded bar/line charts and bottom-right notifications |
| Database | Supabase Postgres (`@supabase/supabase-js`) | Persistent storage for `employees`, `reviews`, and `ai_summaries` |
| AI | Google Gemini (`gemini-3.5-flash-lite`) | Server-only JSON-validated AI features via `src/lib/gemini.ts` |
| Hosting | Vercel | Production hosting and serverless API execution |

### Request & Data Flow

```text
Browser (React Client Components)
   │  httpOnly cookie: crystal_session
   ▼
Next.js Server Components & /api/* Route Handlers
   ├── Role & session check (src/lib/auth.ts -> src/lib/users.ts)
   ├── Supabase Postgres (src/lib/supabase.ts using SUPABASE_SERVICE_ROLE_KEY)
   └── Google Gemini API (src/lib/gemini.ts using GEMINI_API_KEY)
```

---

## 3. Project Folder Structure

```text
├── .env.example                        # Placeholder environment variables
├── .gitignore                          # Excludes .env*, node_modules, .next, .vercel
├── DOCUMENTATION.md                    # Technical documentation (this file)
├── README.md                           # Project overview and quick start
├── SUBMISSION_NOTE.md                  # AI design rationale and future improvements
├── USER_GUIDE.md                       # Plain-language guide for Managers and Employees
├── eslint.config.mjs                   # ESLint configuration
├── next.config.ts                      # Next.js configuration
├── package.json                        # Dependencies and npm scripts
├── postcss.config.mjs                  # Tailwind CSS v4 PostCSS plugin
├── tsconfig.json                       # TypeScript configuration
├── public/
│   └── icon.svg                        # App favicon
├── supabase/
│   ├── schema.sql                      # Tables, constraints, indexes, and RLS policies
│   └── seed.sql                        # 3 managers, 20 employees, 3 months of sample reviews
└── src/
    ├── lib/
    │   ├── auth.ts                     # Server-side httpOnly cookie reader & role guard
    │   ├── gemini.ts                   # Gemini Flash client (timeout, fence strip, retry, error classification)
    │   ├── hr-queries.ts               # Safe predefined Supabase queries for HR assistant
    │   ├── motion.ts                   # Shared Framer Motion animation variants
    │   ├── supabase.ts                 # Server-only Supabase client & error formatter
    │   └── users.ts                    # Hardcoded demo users config (1 admin-manager, 2 managers, 20 employees)
    ├── components/
    │   ├── Avatar.tsx                  # Initials avatar circle
    │   ├── CommandPalette.tsx          # Cmd/Ctrl+K quick jump palette (managers)
    │   ├── ConfirmDialog.tsx           # Accessible confirmation modal
    │   ├── CountUp.tsx                 # Animated stat number counter
    │   ├── EmployeeCombobox.tsx        # Searchable employee picker with keyboard navigation
    │   ├── EmployeeDashboard.tsx       # Employee scores, sparkline, chart, summary, timeline
    │   ├── EmployeeHistoryPanel.tsx    # Selected employee's past reviews in Manager view
    │   ├── EmployeeTrendChart.tsx      # Lazy-loaded Recharts line chart (3M / 6M)
    │   ├── HrQuestionBox.tsx           # Natural-language HR query UI + sortable table
    │   ├── ManagerDashboard.tsx        # Sidebar, stat cards, directory, review form, AI assistant
    │   ├── Navbar.tsx                  # Sticky top navigation bar & mobile account menu
    │   ├── Providers.tsx               # MotionConfig + Sonner Toaster
    │   ├── ReviewForm.tsx              # 1-5 scoring form, AI rewrite, AI consistency check
    │   ├── ReviewTimeline.tsx          # Scroll-linked vertical feedback timeline
    │   ├── ScoreBadge.tsx              # Color-coded score pill
    │   ├── TeamOverviewChart.tsx       # Lazy-loaded Recharts bar chart of team averages
    │   ├── TrendSummaryCard.tsx        # Cached AI 3-month summary + localStorage checklist
    │   └── UnreviewedList.tsx          # Pending & reviewed lists for selected month
    └── app/
        ├── globals.css                 # Design tokens and utility classes
        ├── layout.tsx                  # Root layout, metadata, viewport
        ├── page.tsx                    # Role-based redirect (/login, /manager, or /employee)
        ├── error.tsx                   # Friendly error boundary
        ├── not-found.tsx               # 404 page
        ├── login/
        │   ├── layout.tsx              # Login page title metadata
        │   └── page.tsx                # Split-screen login with role tabs and demo quick-fill
        ├── manager/
        │   └── page.tsx                # Server-guarded Manager dashboard
        ├── employee/
        │   └── page.tsx                # Server-guarded Employee dashboard
        └── api/
            ├── auth/
            │   ├── login/route.ts      # POST login -> sets httpOnly crystal_session cookie
            │   └── logout/route.ts     # POST logout -> clears crystal_session cookie
            ├── employees/route.ts      # GET employees + monthly review status (manager only)
            ├── reviews/route.ts        # GET (role-scoped), POST (manager), DELETE (manager undo)
            └── ai/
                ├── consistency/route.ts # POST score-vs-comment consistency check
                ├── hr-query/route.ts    # POST intent mapping -> safe HR query
                ├── rewrite/route.ts     # POST clearer feedback suggestion
                └── summary/route.ts     # GET cached 3-month employee trend summary
```

---

## 4. Installation and Local Setup Instructions

1. **Prerequisites**: Node.js 18+ (tested on Node 26) and npm.
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment variables**:
   Copy `.env.example` to `.env` (or `.env.local`) and fill in your Supabase and Gemini values:
   ```bash
   cp .env.example .env
   ```
4. **Set up Supabase**: Run `supabase/schema.sql` and `supabase/seed.sql` in your Supabase SQL Editor (see Section 6).
5. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
6. **Build & lint checks**:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

---

## 5. Required Environment Variables

All environment variable names are listed in `.env.example` using placeholder values only:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
GEMINI_API_KEY=your-google-gemini-api-key
```

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase public/publishable key.
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase secret key used by `/api/*` routes (bypasses RLS after server-side session/role checks). Never expose this to the browser.
- `GEMINI_API_KEY`: Server-only Google AI Studio API key for Gemini Flash (`gemini-3.5-flash-lite`). Never expose this to the browser.

---

## 6. Supabase Database Setup, Schema, Relationships, and Required SQL

### Tables & Relationships

1. **`employees`**
   - `id` (`uuid`, primary key)
   - `name` (`text`, not null)
   - `email` (`text`, unique, not null)
   - `role` (`text`, check in `('admin-manager', 'manager', 'employee')`)
   - `department` (`text`, not null)

2. **`reviews`**
   - `id` (`uuid`, primary key, default `gen_random_uuid()`)
   - `employee_id` (`uuid`, references `employees(id)` on delete cascade)
   - `reviewer_id` (`uuid`, references `employees(id)`)
   - `month` (`date`, stored as the first day of the month `YYYY-MM-01`)
   - `output_quality`, `attendance`, `teamwork` (`int`, each `check (between 1 and 5)`)
   - `comment` (`text`, not null)
   - `ai_flag` (`jsonb`, nullable — stores AI consistency warning metadata if overridden)
   - `created_at` (`timestamptz`, default `now()`)
   - **Unique constraint**: `unique (employee_id, month)` prevents duplicate monthly reviews.
   - **Indexes**: `idx_reviews_month (month)` and `idx_reviews_employee_month (employee_id, month desc)`.

3. **`ai_summaries`**
   - `employee_id` (`uuid`, references `employees(id)` on delete cascade)
   - `last_review_id` (`uuid`, references `reviews(id)` on delete cascade)
   - `summary` (`text`, not null)
   - `actions` (`jsonb`, not null, default `'[]'::jsonb`)
   - `created_at` (`timestamptz`, default `now()`)
   - **Primary key**: `(employee_id, last_review_id)` caches AI summaries until a newer review exists.

### Row Level Security (RLS)

`supabase/schema.sql` enables RLS on `employees`, `reviews`, and `ai_summaries` and grants full access only to `service_role`. Direct anonymous browser queries via `anon` are denied; all data access goes through authenticated Next.js server routes.

### Setup Steps
1. Open your Supabase project -> **SQL Editor**.
2. Paste and run `supabase/schema.sql`.
3. Paste and run `supabase/seed.sql` to populate 3 managers, 20 sample employees, and 3 months of sample check-ins (leaving several employees unreviewed for the current month).

---

## 7. Login Instructions and Available User Roles

Demo accounts are configured in `src/lib/users.ts` and match the UUIDs seeded by `supabase/seed.sql`:

- **`admin-manager`** (`rajesh.kulkarni@crystalgroup.in`) and **`manager`** (`meera.nair@crystalgroup.in`, `vikram.joshi@crystalgroup.in`): Redirected to `/manager`. Can view the 20-employee roster, submit monthly reviews, view submitted reviews and employee history, and use the AI assistant.
- **`employee`** (20 seeded employees, e.g., `aarav.sharma@crystalgroup.in`): Redirected to `/employee`. Can view only their own monthly reviews, trend chart, and AI summary.

On `/login`, use the **Manager** / **Employee** role tabs to click any demo row and auto-fill the form (the demo password is displayed on the login page itself), then click **Sign in**.

---

## 8. Step-by-Step Manager User Guide

1. **Sign in** as a Manager on `/login`.
2. **Navigate months**: Use the left/right arrows next to the current month label in the header to switch review months.
3. **Overview tab**:
   - Inspect the 4 stat cards (**Total employees**, **Reviews completed**, **Pending reviews**, **Average performance**).
   - Search or filter (**All** / **Pending** / **Reviewed**) in **Team directory**, and click **Review** on any employee.
   - View **Team overview** (bar chart of dimension averages), **Pending this month**, and **Submitted reviews** for the selected month.
4. **New review tab**:
   - Pick an employee using the searchable combobox (keyboard arrows supported).
   - Inspect their **Previous history** panel on the right.
   - Score **Output Quality**, **Attendance**, and **Teamwork** (`1` to `5`) using mouse or arrow keys.
   - Write a comment; optionally click **Help me make this more specific** to preview an AI rewrite (**Use this** / **Dismiss**).
   - Wait for or trigger the automatic **AI consistency check**. If a mismatch is flagged, click **Edit review** to adjust or **Submit anyway** (confirmed via modal dialog).
   - Click **Submit review**. A toast confirmation appears with a 5-second **Undo** button.
5. **AI assistant tab**: Ask team questions or click sample chips to view sortable results.
6. **Quick jump (`Cmd/Ctrl+K`)**: Press `Cmd+K` / `Ctrl+K` anywhere on `/manager` to jump to an employee or switch months.

---

## 9. Step-by-Step Employee User Guide

1. **Sign in** as an Employee on `/login`.
2. **Score breakdown**: View your latest **Output Quality**, **Attendance**, and **Teamwork** score cards, plus your **Latest average** with month-over-month change and sparkline.
3. **Dimensions over time**: Toggle individual dimensions or switch between **3M** and **6M** ranges on the line chart.
4. **AI Performance Summary**: Read the plain-English summary of your last 3 reviews (clearly labeled as AI-generated, not official manager feedback), check off personal improvement actions (saved in `localStorage`), or click **Regenerate**.
5. **History timeline**: Filter by **All** / **Improved** / **Declined**, and click any monthly card to expand the full manager comment and month-over-month score deltas.

---

## 10. Monthly Performance Review Workflow

```text
Employee is Pending for Month
   │
   ▼
Manager selects Employee & Month -> reviews Previous History
   │
   ▼
Scores Output Quality, Attendance, Teamwork (1-5) + writes Comment
   │
   ├── (Optional) Manager clicks "Help me make this more specific" -> /api/ai/rewrite
   │
   ▼
Debounced AI Consistency Check (/api/ai/consistency)
   ├── Consistent -> Submit directly to POST /api/reviews
   └── Mismatch flagged -> Manager edits OR confirms override via ConfirmDialog
   │
   ▼
Row saved to Supabase `reviews` (UNIQUE employee_id + month; 409 if duplicate)
   │
   ▼
Employee views new review on /employee; /api/ai/summary regenerates & caches in `ai_summaries`
```

---

## 11. AI Features and How They Work

All AI calls are executed server-side in `src/lib/gemini.ts` against `gemini-3.5-flash-lite` with an 8-second `AbortController` timeout, `responseMimeType: "application/json"`, markdown-fence stripping, and a single retry on JSON parse/shape failure. Errors are classified into `missing_key`, `invalid_key`, `quota_exceeded`, `model_unavailable`, `network_error`, `parse_error`, and `unknown`, and fall back gracefully so the app remains usable.

1. **Consistency Check (`/api/ai/consistency`)**: Compares the three `1–5` scores against the manager's comment and returns `{ consistent, severity, issue, suggestion }`.
2. **Feedback Assistant (`/api/ai/rewrite`)**: Suggests a clearer, more specific rewrite without overwriting the manager's draft automatically.
3. **3-Month Trend Summary & Actions (`/api/ai/summary`)**: Summarizes the employee's last 3 reviews and returns 2–3 practical improvement actions, cached in `ai_summaries` by `(employee_id, last_review_id)`.
4. **HR Question Box (`/api/ai/hr-query`)**: Maps natural-language questions to one of four predefined safe queries in `src/lib/hr-queries.ts` (`unreviewed_this_month`, `lowest_scorers_this_month`, `team_average_by_dimension`, `improving_vs_declining`)—never generating raw SQL—with a keyword fallback if Gemini is unavailable.

---

## 12. API Endpoints and Their Purpose

| Method & Path | Access | Purpose |
|---|---|---|
| `POST /api/auth/login` | Public | Validates demo credentials and sets `httpOnly` `crystal_session` cookie |
| `POST /api/auth/logout` | Public | Clears `crystal_session` cookie |
| `GET /api/employees?month=YYYY-MM` | Manager only (`401`/`403`) | Returns 20 employees and their review status/details for `month` |
| `GET /api/reviews` | Authenticated (`401`/`403`) | Employees receive only their own reviews; managers can filter by `employee_id` / `month` |
| `POST /api/reviews` | Manager only (`401`/`403`) | Validates and inserts 1 review row; returns `409` on duplicate `(employee_id, month)` |
| `DELETE /api/reviews?id=<uuid>` | Manager only (`401`/`403`) | Deletes a review created by the current manager (used by 5s Undo) |
| `POST /api/ai/consistency` | Manager only (`401`/`403`) | Checks score vs. comment alignment via Gemini |
| `POST /api/ai/rewrite` | Manager only (`401`/`403`) | Suggests a more specific comment rewrite via Gemini |
| `GET /api/ai/summary?refresh=1` | Employee only (`401`/`403`) | Returns cached or freshly generated 3-month AI summary + actions |
| `POST /api/ai/hr-query` | Manager only (`401`/`403`) | Maps a manager's question to a safe predefined Supabase query |

---

## 13. Security Considerations and Limitations

- **Server-side secrets**: `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are only read in server components and `/api/*` routes, never bundled into client JavaScript.
- **Role enforcement**: `/manager` and `/employee` server components redirect unauthorized roles; `/api/*` routes verify the `crystal_session` cookie against `DEMO_USERS` in `src/lib/users.ts` on every request so tampering with cookie values cannot escalate privileges.
- **No raw SQL from AI**: The HR assistant maps questions to fixed TypeScript/Supabase queries.
- **Prototype limitation**: Authentication uses hardcoded demo users and an unsigned JSON ID cookie rather than Supabase Auth with signed JWTs. Do not treat this demo login as production-grade authentication.

---

## 14. Deployment Instructions (Vercel)

1. Push your repository to GitHub (ensure `.env` is ignored by `.gitignore`).
2. In [Vercel](https://vercel.com/new), import the repository (framework preset: **Next.js**, build command: `npm run build`).
3. Add all four environment variables from `.env.example` under **Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
4. Deploy. Alternatively, use the Vercel CLI: `vercel login` followed by `vercel --prod`.

---

## 15. Troubleshooting Common Errors

- **`layout.css: 404 (Not Found)` in local dev**: Running `npm run build` overwrites `.next/` with production assets while `next dev` is running. Stop `npm run dev` (`Ctrl+C`), run `npm run dev` again, and hard-refresh (`Ctrl+Shift+R`).
- **`Supabase rejected the API key (Invalid API key)`**: Check `.env` and ensure `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` match the keys in Supabase **Project Settings -> API Keys**.
- **`409 Conflict` when submitting a review**: A review already exists in Supabase for that employee and month (`UNIQUE (employee_id, month)`). Switch to another employee or month.
- **AI features show a fallback message**: Check `GEMINI_API_KEY` in `.env`, verify internet connectivity, or check whether Google Gemini free-tier rate limits (`HTTP 429`) were reached. The rest of the app continues working normally.

---

## 16. Known Limitations and Future Improvements

- **Known limitations**:
  - Hardcoded demo users in `src/lib/users.ts` instead of real user accounts.
  - Reviews are append-only in the UI (aside from the 5-second Undo toast immediately after submission); editing an existing past month's review is not yet exposed.
  - Single-team scope (all 20 employees are visible to all managers).
- **Future improvements**:
  - Replace hardcoded login with **Supabase Auth** and per-user Postgres **RLS** policies.
  - Add an explicit edit/update workflow for existing monthly reviews with an audit log.
  - Add per-user rate limiting on `/api/ai/*` and an automated evaluation set for AI consistency prompts.
