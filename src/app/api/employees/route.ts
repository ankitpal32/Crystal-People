import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { DEMO_USERS, isManagerRole } from "@/lib/users";
import {
  formatSupabaseError,
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase";

function normalizeMonth(raw: string | null): string | null {
  if (!raw) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}-01`;
  }
  const match = raw.trim().match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  if (!match) return null;
  const monthNum = Number(match[2]);
  if (monthNum < 1 || monthNum > 12) return null;
  return `${match[1]}-${match[2]}-01`;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isManagerRole(user.role)) {
    return NextResponse.json(
      { error: "Forbidden: manager access required." },
      { status: 403 }
    );
  }

  const month = normalizeMonth(req.nextUrl.searchParams.get("month"));
  if (!month) {
    return NextResponse.json(
      { error: "Invalid month format. Expected YYYY-MM." },
      { status: 400 }
    );
  }

  // Local demo fallback only when Supabase env vars are not configured.
  if (!isSupabaseConfigured()) {
    const demoEmployees = DEMO_USERS.filter((u) => u.role === "employee")
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((emp) => ({
        id: emp.id,
        name: emp.name,
        email: emp.email,
        role: emp.role,
        department: emp.department,
        reviewed: false,
        review: null,
      }));

    return NextResponse.json({
      month: month.slice(0, 7),
      employees: demoEmployees,
      demoFallback: true,
    });
  }

  try {
    const supabase = getSupabaseClient();

    const { data: employees, error: empError } = await supabase
      .from("employees")
      .select("id, name, email, role, department")
      .eq("role", "employee")
      .order("name", { ascending: true });

    if (empError) {
      return NextResponse.json(
        { error: formatSupabaseError(empError.message) },
        { status: 500 }
      );
    }

    const { data: reviews, error: revError } = await supabase
      .from("reviews")
      .select(
        "id, employee_id, reviewer_id, output_quality, attendance, teamwork, created_at"
      )
      .eq("month", month);

    if (revError) {
      return NextResponse.json(
        { error: formatSupabaseError(revError.message) },
        { status: 500 }
      );
    }

    const reviewByEmployee = new Map(
      (reviews ?? []).map((r) => [r.employee_id, r])
    );

    const enriched = (employees ?? []).map((emp) => {
      const review = reviewByEmployee.get(emp.id) ?? null;
      return {
        ...emp,
        reviewed: Boolean(review),
        review,
      };
    });

    return NextResponse.json({
      month: month.slice(0, 7),
      employees: enriched,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json(
      { error: formatSupabaseError(message) },
      { status: 500 }
    );
  }
}
