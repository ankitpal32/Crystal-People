-- Crystal People (Lite) seed script
-- Populates 1 admin-manager, 2 managers, 20 employees, and 3 months of review history.
-- Leaves 6 employees deliberately unreviewed for the current month.

truncate table ai_summaries, reviews, employees cascade;

insert into employees (id, name, email, role, department) values
  ('00000000-0000-4000-8000-000000000001', 'Rajesh Kulkarni', 'rajesh.kulkarni@crystalgroup.in', 'admin-manager', 'Operations'),
  ('00000000-0000-4000-8000-000000000002', 'Meera Nair', 'meera.nair@crystalgroup.in', 'manager', 'Engineering'),
  ('00000000-0000-4000-8000-000000000003', 'Vikramaditya Joshi', 'vikram.joshi@crystalgroup.in', 'manager', 'Sales & Support'),
  ('00000000-0000-4000-8000-000000000101', 'Aarav Sharma', 'aarav.sharma@crystalgroup.in', 'employee', 'Engineering'),
  ('00000000-0000-4000-8000-000000000102', 'Ananya Iyer', 'ananya.iyer@crystalgroup.in', 'employee', 'Engineering'),
  ('00000000-0000-4000-8000-000000000103', 'Rohan Deshmukh', 'rohan.deshmukh@crystalgroup.in', 'employee', 'Engineering'),
  ('00000000-0000-4000-8000-000000000104', 'Priya Menon', 'priya.menon@crystalgroup.in', 'employee', 'Product'),
  ('00000000-0000-4000-8000-000000000105', 'Karthik Subramanian', 'karthik.s@crystalgroup.in', 'employee', 'Engineering'),
  ('00000000-0000-4000-8000-000000000106', 'Sneha Patel', 'sneha.patel@crystalgroup.in', 'employee', 'Operations'),
  ('00000000-0000-4000-8000-000000000107', 'Arjun Verma', 'arjun.verma@crystalgroup.in', 'employee', 'Sales & Support'),
  ('00000000-0000-4000-8000-000000000108', 'Divya Krishnan', 'divya.krishnan@crystalgroup.in', 'employee', 'Product'),
  ('00000000-0000-4000-8000-000000000109', 'Siddharth Rao', 'siddharth.rao@crystalgroup.in', 'employee', 'Engineering'),
  ('00000000-0000-4000-8000-000000000110', 'Neha Gupta', 'neha.gupta@crystalgroup.in', 'employee', 'Sales & Support'),
  ('00000000-0000-4000-8000-000000000111', 'Aditya Malhotra', 'aditya.malhotra@crystalgroup.in', 'employee', 'Operations'),
  ('00000000-0000-4000-8000-000000000112', 'Pooja Chawla', 'pooja.chawla@crystalgroup.in', 'employee', 'Sales & Support'),
  ('00000000-0000-4000-8000-000000000113', 'Nikhil Agarwal', 'nikhil.agarwal@crystalgroup.in', 'employee', 'Finance'),
  ('00000000-0000-4000-8000-000000000114', 'Kavya Reddy', 'kavya.reddy@crystalgroup.in', 'employee', 'Engineering'),
  ('00000000-0000-4000-8000-000000000115', 'Manish Tiwari', 'manish.tiwari@crystalgroup.in', 'employee', 'Operations'),
  ('00000000-0000-4000-8000-000000000116', 'Ritu Sengupta', 'ritu.sengupta@crystalgroup.in', 'employee', 'Product'),
  ('00000000-0000-4000-8000-000000000117', 'Varun Kapoor', 'varun.kapoor@crystalgroup.in', 'employee', 'Sales & Support'),
  ('00000000-0000-4000-8000-000000000118', 'Shruti Kulkarni', 'shruti.kulkarni@crystalgroup.in', 'employee', 'Finance'),
  ('00000000-0000-4000-8000-000000000119', 'Deepak Yadav', 'deepak.yadav@crystalgroup.in', 'employee', 'Operations'),
  ('00000000-0000-4000-8000-000000000120', 'Ishita Banerjee', 'ishita.banerjee@crystalgroup.in', 'employee', 'Engineering');

with months as (
  select
    (date_trunc('month', current_date) - interval '2 months')::date as m2,
    (date_trunc('month', current_date) - interval '1 month')::date as m1,
    date_trunc('month', current_date)::date as m0
)
insert into reviews (employee_id, reviewer_id, month, output_quality, attendance, teamwork, comment, ai_flag)
select * from (
  -- 2 months ago (all 20 employees reviewed)
  select '00000000-0000-4000-8000-000000000101'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m2, 4, 5, 4, 'Delivered the billing API refactor ahead of schedule with clean unit tests.', null::jsonb from months
  union all select '00000000-0000-4000-8000-000000000102'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m2, 5, 5, 5, 'Mentored two junior engineers and resolved three production bugs cleanly.', null from months
  union all select '00000000-0000-4000-8000-000000000103'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m2, 3, 2, 3, 'Code quality is acceptable, though missed morning standups twice this month.', null from months
  union all select '00000000-0000-4000-8000-000000000104'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 4, 4, 5, 'Clear PRDs and smooth handoffs with engineering during sprint planning.', null from months
  union all select '00000000-0000-4000-8000-000000000105'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m2, 4, 4, 4, 'Steady sprint velocity and reliable code reviews.', null from months
  union all select '00000000-0000-4000-8000-000000000106'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 5, 5, 4, 'Vendor onboarding tracker is up to date with zero escalations.', null from months
  union all select '00000000-0000-4000-8000-000000000107'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m2, 2, 3, 3, 'Follow-up cadence on inbound leads slipped; several CRM notes were incomplete.', null from months
  union all select '00000000-0000-4000-8000-000000000108'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 4, 5, 4, 'User interviews were well-structured and surfaced key onboarding friction.', null from months
  union all select '00000000-0000-4000-8000-000000000109'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m2, 3, 4, 2, 'Good technical output, but needs to share design decisions earlier with peers.', null from months
  union all select '00000000-0000-4000-8000-000000000110'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m2, 4, 4, 5, 'Closed two mid-market renewals and helped train the new support associate.', null from months
  union all select '00000000-0000-4000-8000-000000000111'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 3, 3, 4, 'Handled warehouse dispatch audits well; reporting turnaround can be faster.', null from months
  union all select '00000000-0000-4000-8000-000000000112'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m2, 5, 4, 5, 'Highest CSAT score on the support desk this month.', null from months
  union all select '00000000-0000-4000-8000-000000000113'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 4, 5, 4, 'Monthly GST reconciliation completed two days before deadline.', null from months
  union all select '00000000-0000-4000-8000-000000000114'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m2, 4, 4, 4, 'Solid frontend polish on the reporting module.', null from months
  union all select '00000000-0000-4000-8000-000000000115'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 2, 2, 3, 'Missed two scheduled inventory checks and arrived late on three Mondays.', null from months
  union all select '00000000-0000-4000-8000-000000000116'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 4, 5, 4, 'Shipped the Q3 roadmap deck with clear metrics.', null from months
  union all select '00000000-0000-4000-8000-000000000117'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m2, 3, 4, 4, 'Consistent call volume; needs sharper objection handling on enterprise demos.', null from months
  union all select '00000000-0000-4000-8000-000000000118'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 5, 5, 4, 'Clean payroll run and zero discrepancies in vendor payouts.', null from months
  union all select '00000000-0000-4000-8000-000000000119'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m2, 3, 3, 3, 'Met baseline SLAs for facilities requests.', null from months
  union all select '00000000-0000-4000-8000-000000000120'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m2, 4, 5, 5, 'Great pairing sessions with QA that caught edge cases before release.', null from months

  -- 1 month ago (all 20 employees reviewed)
  union all select '00000000-0000-4000-8000-000000000101'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m1, 5, 5, 4, 'Reduced checkout query latency by 40% and documented the indexing changes.', null from months
  union all select '00000000-0000-4000-8000-000000000102'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m1, 5, 4, 5, 'Led the incident post-mortem constructively and automated the regression check.', null from months
  union all select '00000000-0000-4000-8000-000000000103'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m1, 3, 3, 3, 'Attendance improved compared to last month; PR turnaround still takes too long.', null from months
  union all select '00000000-0000-4000-8000-000000000104'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 4, 5, 5, 'Strong stakeholder alignment on the mobile checkout redesign.', null from months
  union all select '00000000-0000-4000-8000-000000000105'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m1, 4, 4, 4, 'Dependable delivery on background job retries.', null from months
  union all select '00000000-0000-4000-8000-000000000106'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 4, 5, 5, 'Negotiated better SLA terms with two regional logistics partners.', null from months
  union all select '00000000-0000-4000-8000-000000000107'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m1, 3, 3, 3, 'CRM hygiene is better, though pipeline conversion remains below target.', null from months
  union all select '00000000-0000-4000-8000-000000000108'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 5, 5, 4, 'Analytics funnel dashboard helped product spot a 12% drop-off.', null from months
  union all select '00000000-0000-4000-8000-000000000109'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m1, 4, 4, 3, 'Communicated API contract changes earlier this sprint; keep it up.', null from months
  union all select '00000000-0000-4000-8000-000000000110'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m1, 5, 4, 5, 'Exceeded monthly renewal quota by 15%.', null from months
  union all select '00000000-0000-4000-8000-000000000111'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 4, 4, 4, 'Dispatch reports are now arriving on time every Friday.', null from months
  union all select '00000000-0000-4000-8000-000000000112'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m1, 4, 5, 5, 'Zero escalated tickets and great documentation of common fixes.', null from months
  union all select '00000000-0000-4000-8000-000000000113'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 4, 4, 4, 'Smooth quarterly close with clear audit trails.', null from months
  union all select '00000000-0000-4000-8000-000000000114'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m1, 5, 4, 5, 'Owned the accessibility fixes across all form components.', null from months
  union all select '00000000-0000-4000-8000-000000000115'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 2, 2, 2, 'Repeated delays in daily stock reconciliation; needs a structured checklist.', null from months
  union all select '00000000-0000-4000-8000-000000000116'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 4, 4, 4, 'Good coordination with sales on customer feature requests.', null from months
  union all select '00000000-0000-4000-8000-000000000117'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m1, 4, 4, 4, 'Noticeably sharper demo flow after shadow sessions.', null from months
  union all select '00000000-0000-4000-8000-000000000118'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 5, 5, 5, 'Automated expense categorization saved the finance team 4 hours a week.', null from months
  union all select '00000000-0000-4000-8000-000000000119'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m1, 3, 4, 3, 'Steady execution on routine facilities tickets.', null from months
  union all select '00000000-0000-4000-8000-000000000120'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m1, 5, 5, 4, 'Shipped dark-mode contrast fixes and helped unblock mobile build.', null from months

  -- Current month (14 reviewed, 6 deliberately unreviewed: 103, 107, 111, 115, 117, 120)
  union all select '00000000-0000-4000-8000-000000000101'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m0, 5, 5, 5, 'Owned the payment webhook migration end-to-end with zero downtime.', null from months
  union all select '00000000-0000-4000-8000-000000000102'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m0, 5, 5, 5, 'Consistently sets the bar for code quality and cross-team support.', null from months
  union all select '00000000-0000-4000-8000-000000000104'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m0, 4, 5, 4, 'Kept scope tight for the Q4 release so engineering hit the freeze date.', null from months
  union all select '00000000-0000-4000-8000-000000000105'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m0, 4, 4, 5, 'Stepped in to cover on-call handoffs while a teammate was out.', null from months
  union all select '00000000-0000-4000-8000-000000000106'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m0, 5, 5, 4, 'Smooth year-end vendor renewals with 6% cost savings.', null from months
  union all select '00000000-0000-4000-8000-000000000108'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m0, 4, 4, 4, 'Delivered usability test synthesis within 48 hours of sessions.', null from months
  union all select '00000000-0000-4000-8000-000000000109'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m0, 4, 4, 4, 'Good collaboration with frontend on the new search filters.', null from months
  union all select '00000000-0000-4000-8000-000000000110'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m0, 5, 5, 5, 'Top performer in Sales & Support this month with 100% renewal retention.', null from months
  union all select '00000000-0000-4000-8000-000000000112'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, m0, 4, 5, 4, 'Fast response times on priority enterprise tickets.', null from months
  union all select '00000000-0000-4000-8000-000000000113'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m0, 4, 5, 4, 'Prepared clean statutory compliance schedules ahead of external review.', null from months
  union all select '00000000-0000-4000-8000-000000000114'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, m0, 4, 4, 5, 'Great mentorship for our newest intern on React testing.', null from months
  union all select '00000000-0000-4000-8000-000000000116'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m0, 4, 5, 4, 'Clear release notes and customer migration guide.', null from months
  union all select '00000000-0000-4000-8000-000000000118'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m0, 5, 5, 5, 'Zero errors in Q4 budget variance reporting.', null from months
  union all select '00000000-0000-4000-8000-000000000119'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, m0, 5, 5, 5, 'Helpful during office move logistics, though arrived late twice and missed two ticket deadlines.', '{"consistent": false, "severity": "high", "issue": "All scores are 5/5, but the comment notes lateness and missed deadlines.", "suggestion": "Adjust attendance or output quality scores, or clarify the context in the comment."}'::jsonb from months
) as seeded(employee_id, reviewer_id, month, output_quality, attendance, teamwork, comment, ai_flag);
