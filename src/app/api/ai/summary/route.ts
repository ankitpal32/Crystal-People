import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";
import { getSupabaseClient, formatSupabaseError } from "@/lib/supabase";
import { callGeminiJson } from "@/lib/gemini";

export const dynamic = "force-dynamic";

interface SummaryResult {
  summary: string;
  actions: string[];
}

function isSummaryResult(value: unknown): value is SummaryResult {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.summary === "string" &&
    Array.isArray(v.actions) &&
    v.actions.every((a) => typeof a === "string")
  );
}

const SYSTEM_PROMPT = `You summarise an employee's last 3 monthly check-ins in plain, supportive English.
Return JSON only with exact keys:
{"summary": string, "actions": string[]}
Provide 2-3 concrete, practical improvement actions (especially if any score is 3 or below). Keep the summary to 2-3 sentences.`;

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (isManagerRole(user.role)) {
    return NextResponse.json(
      { error: "Trend summary is for employee dashboards." },
      { status: 403 }
    );
  }

  const url = new URL(req.url);
  const forceRefresh = url.searchParams.get("refresh") === "1";

  try {
    const supabase = getSupabaseClient();
    const { data: reviews, error: revError } = await supabase
      .from("reviews")
      .select("id, month, output_quality, attendance, teamwork, comment, created_at")
      .eq("employee_id", user.id)
      .order("month", { ascending: false })
      .limit(3);

    if (revError) {
      return NextResponse.json(
        { error: formatSupabaseError(revError.message) },
        { status: 500 }
      );
    }

    if (!reviews || reviews.length === 0) {
      return NextResponse.json({
        summary: null,
        actions: [],
        cached: false,
      });
    }

    const latestReviewId = reviews[0].id;
    const latestReviewCreatedAt = new Date(reviews[0].created_at ?? 0).getTime();

    // Check cache first so page reloads do not re-call Gemini, unless a review
    // was modified more recently than the cached summary.
    if (!forceRefresh) {
      const { data: cached } = await supabase
        .from("ai_summaries")
        .select("summary, actions, created_at")
        .eq("employee_id", user.id)
        .eq("last_review_id", latestReviewId)
        .maybeSingle();

      if (
        cached &&
        new Date(cached.created_at).getTime() >= latestReviewCreatedAt
      ) {
        return NextResponse.json(
          {
            summary: cached.summary,
            actions: Array.isArray(cached.actions) ? cached.actions : [],
            created_at: cached.created_at,
            cached: true,
          },
          { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      }
    }

    const compactHistory = reviews.map((r) => ({
      month: r.month.slice(0, 7),
      output_quality: r.output_quality,
      attendance: r.attendance,
      teamwork: r.teamwork,
      comment: r.comment,
    }));

    const aiResult = await callGeminiJson<SummaryResult>({
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: `Recent check-ins (newest first): ${JSON.stringify(compactHistory)}`,
      validate: isSummaryResult,
    });

    if (!aiResult.ok) {
      // Deterministic fallback summary without caching so a future load can use AI once available.
      const latest = reviews[0];
      const avg = (
        (latest.output_quality + latest.attendance + latest.teamwork) /
        3
      ).toFixed(1);
      return NextResponse.json({
        summary: `Across your last ${reviews.length} check-in(s), your latest monthly average is ${avg}/5.`,
        actions: [
          "Review your manager's latest feedback and pick one focus area for this month.",
          "Check in mid-month with your manager on any score below 4.",
        ],
        cached: false,
        fallback: true,
        fallbackReason: aiResult.reason,
        errorType: aiResult.errorType,
      });
    }

    const nowIso = new Date().toISOString();
    await supabase.from("ai_summaries").upsert(
      {
        employee_id: user.id,
        last_review_id: latestReviewId,
        summary: aiResult.data.summary,
        actions: aiResult.data.actions.slice(0, 3),
        created_at: nowIso,
      },
      { onConflict: "employee_id,last_review_id" }
    );

    return NextResponse.json({
      summary: aiResult.data.summary,
      actions: aiResult.data.actions.slice(0, 3),
      created_at: nowIso,
      cached: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json(
      { error: formatSupabaseError(message) },
      { status: 500 }
    );
  }
}
