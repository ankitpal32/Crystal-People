const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

export function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export type GeminiResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: string };

async function callGeminiOnce(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function callGeminiJson<T>(options: {
  systemPrompt: string;
  userPrompt: string;
  validate: (value: unknown) => value is T;
  timeoutMs?: number;
}): Promise<GeminiResult<T>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your-google-gemini-api-key") {
    return { ok: false, reason: "GEMINI_API_KEY is not configured." };
  }

  const timeoutMs = options.timeoutMs ?? 8000;

  // Try once, then retry once only if JSON parsing or shape validation fails.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const prompt =
        attempt === 0
          ? options.userPrompt
          : `${options.userPrompt}\n\nReturn valid JSON only, with no markdown or extra text.`;

      const rawText = await callGeminiOnce(
        apiKey,
        options.systemPrompt,
        prompt,
        timeoutMs
      );
      const cleaned = stripMarkdownFences(rawText);
      const parsed: unknown = JSON.parse(cleaned);

      if (options.validate(parsed)) {
        return { ok: true, data: parsed };
      }

      if (attempt === 1) {
        return { ok: false, reason: "AI response did not match expected schema." };
      }
    } catch (err) {
      const isParseError = err instanceof SyntaxError;
      if (isParseError && attempt === 0) {
        continue;
      }
      const reason =
        err instanceof Error && err.name === "AbortError"
          ? "AI request timed out."
          : err instanceof Error
          ? err.message
          : "AI request failed.";
      return { ok: false, reason };
    }
  }

  return { ok: false, reason: "AI request failed." };
}
