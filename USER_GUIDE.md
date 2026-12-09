# Crystal People (Lite) — User Guide

A quick guide for Managers and Employees using **Crystal People (Lite)** for monthly performance check-ins.

---

## 1. Signing In

1. Open the app (e.g., `http://localhost:3000` or your deployed Vercel URL).
2. On the login screen, pick your role tab (**Manager** or **Employee**).
3. Click any demo account row to auto-fill the email and password (the demo password is shown on the login card), or type your credentials manually.
4. Click **Sign in**.
   - Managers are taken to `/manager`.
   - Employees are taken to `/employee`.
5. To switch accounts, click **Sign out** in the top navigation bar.

---

## 2. Manager Guide

### Navigating the Dashboard
- **Month Switcher**: Use the `<` and `>` arrows at the top right to switch between months.
- **Sidebar Tabs** (left side on desktop, top bar on mobile):
  - **Overview**: View the 4 summary cards (**Total employees**, **Reviews completed**, **Pending reviews**, **Average performance**), search/filter the **Team directory**, check the **Team overview** chart, see **Pending this month**, and read **Submitted reviews**.
  - **New review**: Score an employee and submit a monthly check-in.
  - **AI assistant**: Ask plain-English questions about team review status and trends.
- **Quick Jump (`Cmd+K` / `Ctrl+K`)**: Press `Cmd+K` (Mac) or `Ctrl+K` (Windows) to quickly jump to an employee or change months.

### Submitting a Monthly Review
1. Go to **New review** (or click **Review** next to any employee in **Team directory** or **Pending this month**).
2. Confirm the **Employee** and inspect their **Previous history** panel on the right.
3. Score **Output Quality**, **Attendance**, and **Teamwork** from **1 to 5** (`1 = Needs attention`, `3 = Meets expectations`, `5 = Exceptional`).
4. Write a short, specific **Comment**.
   - *(Optional)* Click **Help me make this more specific** to see an AI-suggested rewrite. Click **Use this** to apply it or **Dismiss** to keep your own text.
5. An automatic **AI check** compares your scores and comment:
   - If they align, you will see **Looks consistent**.
   - If there is a mismatch (e.g., `5/5/5` with a comment mentioning missed deadlines), an amber warning appears. You can click **Edit review** or **Submit anyway** (which asks you to confirm).
6. Click **Submit review**. A confirmation toast appears at the bottom right with a 5-second **Undo** option if you need to revert it immediately.

### Asking the HR Assistant
1. Open the **AI assistant** tab.
2. Type a question (e.g., *"Who hasn't been reviewed this month?"* or *"Lowest scorers this month"*) or click one of the example chips.
3. View the results in the table (click column headers on desktop to sort).

---

## 3. Employee Guide

### Viewing Your Scores & Feedback
1. After signing in, you will see your personalized welcome header and your latest **Output Quality**, **Attendance**, and **Teamwork** score cards.
2. Below the score cards, the summary strip shows your **Latest average**, how it changed compared to the previous month, and a trend sparkline.
3. **Dimensions over time**: Use the dimension pills (**Output**, **Attendance**, **Teamwork**) to show/hide lines, or switch between **3M** and **6M** views.

### AI Performance Summary
- The **AI Performance Summary** card summarizes your last 3 reviews in plain English and lists 2–3 suggested focus areas.
- Note: This is clearly labeled as an AI-generated summary, not official manager feedback.
- You can check off action items as a personal checklist (saved in your browser) or click **Regenerate** to refresh the summary.

### Feedback Timeline
- Scroll down to **History** to read your monthly check-ins newest first.
- Use the **All**, **Improved**, or **Declined** chips to filter entries.
- Click any monthly card to expand the full manager comment and see month-over-month score changes.
