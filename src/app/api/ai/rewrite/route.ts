import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";
import { callGeminiJson } from "@/lib/gemini";

interface RewriteResult {
  needs_improvement: boolean;
  reason: string;
  rewrite: string;
}

function isRewriteResult(value: unknown): value is RewriteResult {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.needs_improvement === "boolean" &&
    typeof v.reason === "string" &&
    typeof v.rewrite === "string"
  );
}

const SYSTEM_PROMPT = `You help managers turn vague or short check-in notes into clear, constructive feedback.
Return JSON only with exact keys:
{"needs_improvement": boolean, "reason": string, "rewrite": string}
Keep the rewrite concise (1-2 sentences), grounded in the given scores, and avoid inventing specific project names.`;

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isManagerRole(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: {
    output_quality?: number;
    attendance?: number;
    teamwork?: number;
    comment?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (comment.length < 3) {
    return NextResponse.json(
      { error: "Enter a short draft comment first." },
      { status: 400 }
    );
  }

  const userPrompt = `Scores (1-5): Output Quality=${body.output_quality}, Attendance=${body.attendance}, Teamwork=${body.teamwork}.
Draft comment: "${comment}"`;

  const result = await callGeminiJson<RewriteResult>({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    validate: isRewriteResult,
  });

  if (!result.ok) {
    return NextResponse.json({
      needs_improvement: false,
      reason: result.reason,
      rewrite: "",
      fallback: true,
      errorType: result.errorType,
    });
  }

  return NextResponse.json(result.data);
}
