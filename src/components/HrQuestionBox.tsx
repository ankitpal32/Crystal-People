"use client";

import { useState } from "react";
import type { HrQueryResponse } from "@/lib/hr-queries";

const SAMPLE_QUESTIONS = [
  "Who hasn't been reviewed this month?",
  "Lowest scorers this month",
  "Team average by dimension",
];

export default function HrQuestionBox() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HrQueryResponse | null>(null);

  async function runQuestion(q: string) {
    const trimmed = q.trim();
    if (trimmed.length < 3) {
      setError("Enter a short question.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/hr-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = (await res.json()) as HrQueryResponse & { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not run query.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while querying team data.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runQuestion(question);
  }

  return (
    <section className="card-surface p-6">
      <h2
        className="text-base font-semibold"
        style={{ color: "var(--text)" }}
      >
        Ask about the team
      </h2>

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <label htmlFor="hr-question" className="sr-only">
          Ask a question about team reviews
        </label>
        <input
          id="hr-question"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about pending reviews, averages, or trends..."
          className="control-input flex-1 px-3 text-sm"
        />
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "Checking..." : "Ask"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setQuestion(sample);
              void runQuestion(sample);
            }}
            className="px-2.5 py-1 text-xs transition-colors"
            style={{
              backgroundColor: "var(--surface-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-muted)",
              borderRadius: "var(--radius-pill)",
            }}
          >
            {sample}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 px-3 py-2 text-xs"
          style={{
            backgroundColor: "var(--error-bg)",
            border: "1px solid var(--error-border)",
            color: "var(--error-text)",
            borderRadius: "var(--radius-control)",
          }}
        >
          {error}
        </p>
      )}

      {result && (
        <div
          aria-live="polite"
          className="mt-4 p-4 text-sm"
          style={{
            backgroundColor: "var(--surface-subtle)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-control)",
          }}
        >
          <p className="font-medium" style={{ color: "var(--text)" }}>
            {result.title}
          </p>
          <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
            {result.summary}
          </p>
          {result.items.length > 0 && (
            <ul
              className="mt-3 divide-y"
              style={{ borderColor: "var(--border)" }}
            >
              {result.items.map((item, idx) => (
                <li
                  key={`${item.label}-${idx}`}
                  style={{ borderColor: "var(--border)" }}
                  className="flex items-center justify-between gap-2 py-2 text-xs first:pt-0 last:pb-0"
                >
                  <span className="font-medium" style={{ color: "var(--text)" }}>
                    {item.label}
                  </span>
                  <span
                    className="tabular-nums text-right"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.detail}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
