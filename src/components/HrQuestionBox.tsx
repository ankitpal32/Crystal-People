"use client";

import { useState } from "react";
import type { HrQueryResponse } from "@/lib/hr-queries";

const SAMPLE_QUESTIONS = [
  "Who hasn't been reviewed this month?",
  "Lowest scorers this month",
  "Team average by dimension",
  "Who is improving vs declining?",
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
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">Ask HR assistant</h2>
      <p className="mt-1 text-xs text-slate-500">
        Maps your question to safe, predefined team queries.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setQuestion(sample);
              void runQuestion(sample);
            }}
            className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:border-teal-700 hover:bg-white"
          >
            {sample}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. Who is still unreviewed this month?"
          className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {loading ? "..." : "Ask"}
        </button>
      </form>

      {error && (
        <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3.5 text-sm">
          <p className="font-medium text-slate-900">{result.title}</p>
          <p className="mt-0.5 text-xs text-slate-600">{result.summary}</p>
          {result.items.length > 0 && (
            <ul className="mt-2.5 divide-y divide-slate-200">
              {result.items.map((item, idx) => (
                <li
                  key={`${item.label}-${idx}`}
                  className="flex items-center justify-between py-1.5 text-xs"
                >
                  <span className="font-medium text-slate-800">
                    {item.label}
                  </span>
                  <span className="text-slate-600">{item.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
