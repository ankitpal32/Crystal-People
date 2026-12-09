import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";
import { getSupabaseClient, formatSupabaseError } from "@/lib/supabase";

export const dynamic = "force-dynamic";

interface CreateReviewBody {
  employee_id?: unknown;
  month?: unknown;
  output_quality?: unknown;
  attendance?: unknown;
  teamwork?: unknown;
  comment?: unknown;
  ai_flag?: unknown;
}

function isValidScore(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

function normalizeMonth(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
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

  const requestedEmployeeId = req.nextUrl.searchParams
    .get("employee_id")
    ?.trim();

  if (!isManagerRole(user.role)) {
    if (requestedEmployeeId && requestedEmployeeId !== user.id) {
      return NextResponse.json(
        { error: "Forbidden: you can only view your own reviews." },
        { status: 403 }
      );
    }
  }

  const targetEmployeeId = isManagerRole(user.role)
    ? requestedEmployeeId || null
    : user.id;

  const monthParam = req.nextUrl.searchParams.get("month");
  const normalizedMonth = monthParam ? normalizeMonth(monthParam) : null;
  if (monthParam && !normalizedMonth) {
    return NextResponse.json(
      { error: "Invalid month format. Expected YYYY-MM." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseClient();
    let query = supabase
      .from("reviews")
      .select(
        "id, employee_id, reviewer_id, month, output_quality, attendance, teamwork, comment, ai_flag, created_at"
      )
      .order("month", { ascending: false });

    if (targetEmployeeId) {
      query = query.eq("employee_id", targetEmployeeId);
    }
    if (normalizedMonth) {
      query = query.eq("month", normalizedMonth);
    }

    const [{ data, error }, { data: empRows }] = await Promise.all([
      query,
      supabase.from("employees").select("id, name, department"),
    ]);

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseError(error.message) },
        { status: 500 }
      );
    }

    const empMap = new Map((empRows ?? []).map((e) => [e.id, e]));
    const currentEmp = empMap.get(user.id);

    const reviews = (data ?? []).map((row) => ({
      ...row,
      reviewer_name: empMap.get(row.reviewer_id)?.name ?? "Manager",
    }));

    return NextResponse.json(
      {
        reviews,
        employee: currentEmp ?? null,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json(
      { error: formatSupabaseError(message) },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isManagerRole(user.role)) {
    return NextResponse.json(
      { error: "Forbidden: only managers can submit reviews." },
      { status: 403 }
    );
  }

  let body: CreateReviewBody;
  try {
    body = (await req.json()) as CreateReviewBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const employeeId =
    typeof body.employee_id === "string" ? body.employee_id.trim() : "";
  if (!employeeId) {
    return NextResponse.json(
      { error: "Please select a valid employee." },
      { status: 400 }
    );
  }

  const monthDate = normalizeMonth(body.month);
  if (!monthDate) {
    return NextResponse.json(
      { error: "Please select a valid month (YYYY-MM)." },
      { status: 400 }
    );
  }

  if (
    !isValidScore(body.output_quality) ||
    !isValidScore(body.attendance) ||
    !isValidScore(body.teamwork)
  ) {
    return NextResponse.json(
      {
        error:
          "Output Quality, Attendance, and Teamwork must each be a whole number from 1 to 5.",
      },
      { status: 400 }
    );
  }

  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (comment.length < 3) {
    return NextResponse.json(
      { error: "Please enter a brief review comment (at least 3 characters)." },
      { status: 400 }
    );
  }
  if (comment.length > 2000) {
    return NextResponse.json(
      { error: "Comment must be 2000 characters or fewer." },
      { status: 400 }
    );
  }

  const aiFlag =
    body.ai_flag && typeof body.ai_flag === "object" ? body.ai_flag : null;

  try {
    const supabase = getSupabaseClient();

    // Verify target employee directly against Supabase so newly added or renamed
    // employees work without relying on hardcoded config.
    const { data: targetEmployee, error: targetError } = await supabase
      .from("employees")
      .select("id, name, role")
      .eq("id", employeeId)
      .maybeSingle();

    if (targetError) {
      return NextResponse.json(
        { error: formatSupabaseError(targetError.message) },
        { status: 500 }
      );
    }

    if (!targetEmployee || targetEmployee.role !== "employee") {
      return NextResponse.json(
        { error: "Please select a valid employee." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("reviews")
      .insert({
        employee_id: employeeId,
        reviewer_id: user.id,
        month: monthDate,
        output_quality: body.output_quality,
        attendance: body.attendance,
        teamwork: body.teamwork,
        comment,
        ai_flag: aiFlag,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          {
            error: `${targetEmployee.name} already has a review for ${monthDate.slice(
              0,
              7
            )}.`,
          },
          { status: 409 }
        );
      }
      if (error.code === "23514") {
        return NextResponse.json(
          { error: "Scores must be between 1 and 5." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: formatSupabaseError(error.message) },
        { status: 500 }
      );
    }

    return NextResponse.json({ review: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json(
      { error: formatSupabaseError(message) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isManagerRole(user.role)) {
    return NextResponse.json(
      { error: "Forbidden: only managers can undo reviews." },
      { status: 403 }
    );
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json(
      { error: "Review id is required." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("reviews")
      .delete()
      .eq("id", id)
      .eq("reviewer_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: formatSupabaseError(error.message) },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json(
      { error: formatSupabaseError(message) },
      { status: 500 }
    );
  }
}
