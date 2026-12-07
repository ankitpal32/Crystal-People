"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { HrQueryResponse } from "@/lib/hr-queries";
import { fadeRise } from "@/lib/motion";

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
  const [sortCol, setSortCol] = useState<"label" | "detail">("label");
  const [sortAsc, setSortAsc] = useState(true);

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
      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        return;
      }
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

  function toggleSort(col: "label" | "detail") {
    if (sortCol === col) {
      setSortAsc((a) => !a);
    } else {
      setSortCol(col);
      setSortAsc(true);
    }
  }

  const sortedItems = useMemo(() => {
    if (!result) return [];
    const copy = [...result.items];
    copy.sort((a, b) => {
      const cmp = a[sortCol].localeCompare(b[sortCol], undefined, {
        numeric: true,
      });
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [result, sortCol, sortAsc]);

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
        <motion.button
          type="submit"
          disabled={loading}
          whileTap={{ scale: 0.98 }}
          className="btn-primary"
        >
          {loading ? "Checking..." : "Ask"}
        </motion.button>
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
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
          style={{
            backgroundColor: "var(--error-bg)",
            border: "1px solid var(--error-border)",
            color: "var(--error-text)",
            borderRadius: "var(--radius-control)",
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void runQuestion(question)}
            className="font-medium underline"
          >
            Try again
          </button>
        </div>
      )}

      {result && (
        <motion.div
          key={result.title + result.summary}
          variants={fadeRise}
          initial="hidden"
          animate="visible"
          aria-live="polite"
          className="mt-4 overflow-hidden p-4 text-sm"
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
          {sortedItems.length > 0 && (
            <>
              {/* Stacked cards under 640px */}
              <ul
                className="mt-3 divide-y sm:hidden"
                style={{ borderColor: "var(--border)" }}
              >
                {sortedItems.map((item, idx) => (
                  <li
                    key={`${item.label}-${idx}`}
                    style={{ borderColor: "var(--border)" }}
                    className="py-2 text-xs first:pt-0 last:pb-0"
                  >
                    <p className="font-medium" style={{ color: "var(--text)" }}>
                      {item.label}
                    </p>
                    <p
                      className="tabular-nums mt-0.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>

              {/* Sortable table on >= 640px */}
              <div className="mt-3 hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr
                      style={{
                        borderBottom: "1px solid var(--border)",
                        color: "var(--text-muted)",
                      }}
                    >
                      <th className="pb-1.5 font-medium">
                        <button
                          type="button"
                          onClick={() => toggleSort("label")}
                          className="hover:underline"
                        >
                          Item{" "}
                          {sortCol === "label" ? (sortAsc ? "↑" : "↓") : ""}
                        </button>
                      </th>
                      <th className="pb-1.5 text-right font-medium">
                        <button
                          type="button"
                          onClick={() => toggleSort("detail")}
                          className="hover:underline"
                        >
                          Detail{" "}
                          {sortCol === "detail" ? (sortAsc ? "↑" : "↓") : ""}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody
                    className="divide-y"
                    style={{ borderColor: "var(--border)" }}
                  >
                    {sortedItems.map((item, idx) => (
                      <tr
                        key={`${item.label}-${idx}`}
                        style={{ borderColor: "var(--border)" }}
                      >
                        <td
                          className="py-2 font-medium"
                          style={{ color: "var(--text)" }}
                        >
                          {item.label}
                        </td>
                        <td
                          className="tabular-nums py-2 text-right"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {item.detail}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </motion.div>
      )}
    </section>
  );
}
