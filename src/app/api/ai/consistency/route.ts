import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";
import { callGeminiJson } from "@/lib/gemini";

interface ConsistencyResult {
  consistent: boolean;
  severity: "none" | "low" | "high";
  issue: string;
  suggestion: string;
}

function isConsistencyResult(value: unknown): value is ConsistencyResult {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.consistent === "boolean" &&
    (v.severity === "none" || v.severity === "low" || v.severity === "high") &&
    typeof v.issue === "string" &&
    typeof v.suggestion === "string"
  );
}

const SYSTEM_PROMPT = `You check whether a manager's 1-5 scores match their written comment.
Return JSON only with exact keys:
{"consistent": boolean, "severity": "none"|"low"|"high", "issue": string, "suggestion": string}
Flag contradictions like high scores (4-5) paired with complaints (lateness, missed deadlines, poor quality), or low scores (1-2) paired with pure praise. If consistent, set consistent=true, severity="none", issue="", suggestion="".`;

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
  if (!comment) {
    return NextResponse.json({
      consistent: true,
      severity: "none",
      issue: "",
      suggestion: "",
    });
  }

  const userPrompt = `Scores (1-5): Output Quality=${body.output_quality}, Attendance=${body.attendance}, Teamwork=${body.teamwork}.
Comment: "${comment}"`;

  const result = await callGeminiJson<ConsistencyResult>({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    validate: isConsistencyResult,
  });

  if (!result.ok) {
    // Graceful fallback so managers are never blocked when AI fails or hits quota.
    return NextResponse.json({
      consistent: true,
      severity: "none",
      issue: "",
      suggestion: "",
      fallback: true,
      fallbackReason: result.reason,
    });
  }

  return NextResponse.json(result.data);
}
