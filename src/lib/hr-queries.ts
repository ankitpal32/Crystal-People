import { getSupabaseClient } from "./supabase";

export type HrQueryIntent =
  | "unreviewed_this_month"
  | "lowest_scorers_this_month"
  | "team_average_by_dimension"
  | "improving_vs_declining"
  | "unknown";

export interface HrQueryResponse {
  intent: HrQueryIntent;
  title: string;
  summary: string;
  items: Array<{ label: string; detail: string }>;
}

function getCurrentMonthDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export async function runSafeHrQuery(
  intent: HrQueryIntent
): Promise<HrQueryResponse> {
  if (intent === "unknown") {
    return {
      intent: "unknown",
      title: "Question not supported",
      summary:
        "I can't answer that yet. Try asking who hasn't been reviewed this month, lowest scorers this month, team averages by dimension, or who is improving vs declining.",
      items: [],
    };
  }

  const supabase = getSupabaseClient();
  const currentMonth = getCurrentMonthDate();
  const monthLabel = currentMonth.slice(0, 7);

  if (intent === "unreviewed_this_month") {
    const [{ data: employees }, { data: reviews }] = await Promise.all([
      supabase
        .from("employees")
        .select("id, name, department")
        .eq("role", "employee")
        .order("name", { ascending: true }),
      supabase.from("reviews").select("employee_id").eq("month", currentMonth),
    ]);

    const reviewedSet = new Set((reviews ?? []).map((r) => r.employee_id));
    const pending = (employees ?? []).filter((e) => !reviewedSet.has(e.id));

    return {
      intent,
      title: `Unreviewed employees (${monthLabel})`,
      summary:
        pending.length === 0
          ? `All employees have been reviewed for ${monthLabel}.`
          : `${pending.length} employee(s) still need a check-in for ${monthLabel}.`,
      items: pending.map((e) => ({
        label: e.name,
        detail: e.department,
      })),
    };
  }

  if (intent === "lowest_scorers_this_month") {
    const { data: reviews } = await supabase
      .from("reviews")
      .select(
        "employee_id, output_quality, attendance, teamwork, employees!reviews_employee_id_fkey(name, department)"
      )
      .eq("month", currentMonth);

    const scored = (reviews ?? [])
      .map((r) => {
        const avg = (r.output_quality + r.attendance + r.teamwork) / 3;
        const emp = Array.isArray(r.employees) ? r.employees[0] : r.employees;
        return {
          name: emp?.name ?? "Employee",
          department: emp?.department ?? "",
          avg,
          detail: `Avg ${avg.toFixed(1)}/5 (Output ${r.output_quality}, Attendance ${r.attendance}, Teamwork ${r.teamwork})`,
        };
      })
      .sort((a, b) => a.avg - b.avg)
      .slice(0, 5);

    return {
      intent,
      title: `Lowest scorers (${monthLabel})`,
      summary:
        scored.length === 0
          ? `No reviews have been submitted for ${monthLabel} yet.`
          : `Showing the ${scored.length} lowest average scores for ${monthLabel}.`,
      items: scored.map((s) => ({
        label: `${s.name} (${s.department})`,
        detail: s.detail,
      })),
    };
  }

  if (intent === "team_average_by_dimension") {
    const { data: reviews } = await supabase
      .from("reviews")
      .select("output_quality, attendance, teamwork")
      .eq("month", currentMonth);

    const rows = reviews ?? [];
    if (rows.length === 0) {
      return {
        intent,
        title: `Team averages (${monthLabel})`,
        summary: `No reviews have been submitted for ${monthLabel} yet.`,
        items: [],
      };
    }

    const sum = rows.reduce(
      (acc, r) => ({
        output: acc.output + r.output_quality,
        attendance: acc.attendance + r.attendance,
        teamwork: acc.teamwork + r.teamwork,
      }),
      { output: 0, attendance: 0, teamwork: 0 }
    );

    const n = rows.length;
    return {
      intent,
      title: `Team averages (${monthLabel})`,
      summary: `Based on ${n} review(s) submitted in ${monthLabel}.`,
      items: [
        { label: "Output Quality", detail: `${(sum.output / n).toFixed(2)} / 5` },
        { label: "Attendance", detail: `${(sum.attendance / n).toFixed(2)} / 5` },
        { label: "Teamwork", detail: `${(sum.teamwork / n).toFixed(2)} / 5` },
      ],
    };
  }

  // improving_vs_declining: compare oldest vs newest review per employee across recent months
  const { data: reviews } = await supabase
    .from("reviews")
    .select(
      "employee_id, month, output_quality, attendance, teamwork, employees!reviews_employee_id_fkey(name, department)"
    )
    .order("month", { ascending: true });

  const byEmployee = new Map<
    string,
    Array<{ name: string; month: string; avg: number }>
  >();

  for (const r of reviews ?? []) {
    const emp = Array.isArray(r.employees) ? r.employees[0] : r.employees;
    const avg = (r.output_quality + r.attendance + r.teamwork) / 3;
    const list = byEmployee.get(r.employee_id) ?? [];
    list.push({ name: emp?.name ?? "Employee", month: r.month, avg });
    byEmployee.set(r.employee_id, list);
  }

  const movers: Array<{ label: string; detail: string; delta: number }> = [];
  for (const list of byEmployee.values()) {
    if (list.length < 2) continue;
    const first = list[0];
    const last = list[list.length - 1];
    const delta = Number((last.avg - first.avg).toFixed(2));
    if (Math.abs(delta) >= 0.3) {
      const direction = delta > 0 ? "Improving" : "Declining";
      const sign = delta > 0 ? "+" : "";
      movers.push({
        label: last.name,
        detail: `${direction}: ${first.avg.toFixed(1)} -> ${last.avg.toFixed(1)} (${sign}${delta.toFixed(1)})`,
        delta,
      });
    }
  }

  movers.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  return {
    intent,
    title: "Improving vs declining employees",
    summary:
      movers.length === 0
        ? "No significant score shifts (>= 0.3) detected across recent months."
        : `Found ${movers.length} employee(s) with notable score changes over recent months.`,
    items: movers.slice(0, 8).map((m) => ({ label: m.label, detail: m.detail })),
  };
}
