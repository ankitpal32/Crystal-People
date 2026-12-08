const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

export function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export type GeminiErrorType =
  | "missing_key"
  | "invalid_key"
  | "quota_exceeded"
  | "model_unavailable"
  | "network_error"
  | "parse_error"
  | "unknown";

export type GeminiResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: string; errorType: GeminiErrorType };

class GeminiApiError extends Error {
  errorType: GeminiErrorType;
  constructor(message: string, errorType: GeminiErrorType) {
    super(message);
    this.errorType = errorType;
  }
}

function classifyGeminiHttpError(
  status: number,
  apiMessage: string
): { errorType: GeminiErrorType; reason: string } {
  const lower = apiMessage.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("api key") ||
    lower.includes("credentials") ||
    lower.includes("unauthenticated")
  ) {
    return {
      errorType: "invalid_key",
      reason: `Gemini API key rejected (HTTP ${status}): ${apiMessage}`,
    };
  }

  if (
    status === 429 ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted")
  ) {
    return {
      errorType: "quota_exceeded",
      reason: `Gemini free-tier quota or rate limit reached (HTTP ${status}): ${apiMessage}`,
    };
  }

  if (status === 404 || lower.includes("not found") || lower.includes("model")) {
    return {
      errorType: "model_unavailable",
      reason: `Configured Gemini model unavailable (HTTP ${status}): ${apiMessage}`,
    };
  }

  return {
    errorType: "unknown",
    reason: `Gemini HTTP ${status}: ${apiMessage}`,
  };
}

async function callGeminiOnce(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(
      `${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
      {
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
      }
    );

    if (!res.ok) {
      let apiMessage = res.statusText || "Request failed";
      try {
        const errBody = (await res.json()) as {
          error?: { message?: string };
        };
        if (errBody.error?.message) {
          apiMessage = errBody.error.message;
        }
      } catch {
        // Keep statusText if response body is not JSON.
      }
      const classified = classifyGeminiHttpError(res.status, apiMessage);
      throw new GeminiApiError(classified.reason, classified.errorType);
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new GeminiApiError(
        "Gemini returned an empty response.",
        "parse_error"
      );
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
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-google-gemini-api-key") {
    return {
      ok: false,
      errorType: "missing_key",
      reason: "GEMINI_API_KEY is not configured in .env.",
    };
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
        return {
          ok: false,
          errorType: "parse_error",
          reason: "Gemini response did not match the expected JSON format.",
        };
      }
    } catch (err) {
      if (err instanceof GeminiApiError) {
        return { ok: false, errorType: err.errorType, reason: err.message };
      }
      const isParseError = err instanceof SyntaxError;
      if (isParseError && attempt === 0) {
        continue;
      }
      if (err instanceof Error && err.name === "AbortError") {
        return {
          ok: false,
          errorType: "network_error",
          reason: "Gemini request timed out.",
        };
      }
      return {
        ok: false,
        errorType: isParseError ? "parse_error" : "network_error",
        reason:
          err instanceof Error
            ? `Network or AI error: ${err.message}`
            : "AI request failed.",
      };
    }
  }

  return { ok: false, errorType: "unknown", reason: "AI request failed." };
}
