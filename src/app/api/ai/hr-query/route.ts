import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";
import { callGeminiJson } from "@/lib/gemini";
import { runSafeHrQuery, type HrQueryIntent } from "@/lib/hr-queries";
import { formatSupabaseError } from "@/lib/supabase";

interface IntentResult {
  intent: HrQueryIntent;
}

const VALID_INTENTS: HrQueryIntent[] = [
  "unreviewed_this_month",
  "lowest_scorers_this_month",
  "team_average_by_dimension",
  "improving_vs_declining",
  "unknown",
];

function isIntentResult(value: unknown): value is IntentResult {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.intent === "string" &&
    VALID_INTENTS.includes(v.intent as HrQueryIntent)
  );
}

function keywordFallbackIntent(question: string): HrQueryIntent {
  const q = question.toLowerCase();
  if (q.includes("unreviewed") || q.includes("not reviewed") || q.includes("pending") || q.includes("missing")) {
    return "unreviewed_this_month";
  }
  if (q.includes("lowest") || q.includes("bottom") || q.includes("low score")) {
    return "lowest_scorers_this_month";
  }
  if (q.includes("average") || q.includes("dimension") || q.includes("team score")) {
    return "team_average_by_dimension";
  }
  if (q.includes("improv") || q.includes("declin") || q.includes("trend")) {
    return "improving_vs_declining";
  }
  return "unknown";
}

const SYSTEM_PROMPT = `Map the manager's HR question to one predefined query intent. Do NOT write SQL.
Return JSON only: {"intent": "unreviewed_this_month" | "lowest_scorers_this_month" | "team_average_by_dimension" | "improving_vs_declining" | "unknown"}`;

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isManagerRole(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { question?: string };
  try {
    body = (await req.json()) as { question?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (question.length < 3) {
    return NextResponse.json(
      { error: "Please enter a question." },
      { status: 400 }
    );
  }

  const aiResult = await callGeminiJson<IntentResult>({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: `Question: "${question}"`,
    validate: isIntentResult,
  });

  const intent = aiResult.ok ? aiResult.data.intent : keywordFallbackIntent(question);
  try {
    const result = await runSafeHrQuery(intent);

    return NextResponse.json({
      ...result,
      fallback: !aiResult.ok,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json(
      { error: formatSupabaseError(message) },
      { status: 500 }
    );
  }
}
