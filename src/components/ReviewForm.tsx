"use client";

import { useMemo, useState } from "react";
import type { EmployeeStatus } from "./UnreviewedList";

interface ConsistencyWarning {
  consistent: boolean;
  severity: "none" | "low" | "high";
  issue: string;
  suggestion: string;
}

interface RewriteSuggestion {
  needs_improvement: boolean;
  reason: string;
  rewrite: string;
}

interface ReviewFormProps {
  month: string;
  employees: EmployeeStatus[];
  selectedEmployeeId: string;
  onEmployeeChange: (id: string) => void;
  onReviewSubmitted: (message: string) => void;
  onErrorToast: (message: string) => void;
}

function ScoreRow({
  id,
  label,
  hint,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  onChange: (val: number) => void;
}) {
  function handleKeyDown(e: React.KeyboardEvent, score: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, score + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(1, score - 1));
    }
  }

  return (
    <div className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <label
          id={`${id}-label`}
          className="block text-sm font-medium"
          style={{ color: "var(--text)" }}
        >
          {label}
        </label>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          {hint}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        className="flex items-center gap-1.5"
      >
        {[1, 2, 3, 4, 5].map((score) => {
          const active = value === score;
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(score)}
              onKeyDown={(e) => handleKeyDown(e, score)}
              className="tabular-nums flex h-9 w-9 items-center justify-center text-sm font-medium transition-colors focus-visible:outline-none"
              style={{
                borderRadius: "var(--radius-control)",
                backgroundColor: active ? "var(--accent)" : "var(--surface)",
                color: active ? "#ffffff" : "var(--text)",
                border: active
                  ? "1px solid var(--accent)"
                  : "1px solid var(--border-strong)",
              }}
            >
              {score}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ReviewForm({
  month,
  employees,
  selectedEmployeeId,
  onEmployeeChange,
  onReviewSubmitted,
  onErrorToast,
}: ReviewFormProps) {
  const [search, setSearch] = useState("");
  const [outputQuality, setOutputQuality] = useState(4);
  const [attendance, setAttendance] = useState(4);
  const [teamwork, setTeamwork] = useState(4);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkingConsistency, setCheckingConsistency] = useState(false);
  const [consistencyWarning, setConsistencyWarning] =
    useState<ConsistencyWarning | null>(null);
  const [rewriting, setRewriting] = useState(false);
  const [rewriteSuggestion, setRewriteSuggestion] =
    useState<RewriteSuggestion | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [employees, search]);

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  async function saveReview(aiFlag: ConsistencyWarning | null) {
    setInlineError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: selectedEmployeeId,
          month,
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment: comment.trim(),
          ai_flag: aiFlag,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        const msg = data.error || "Could not save review.";
        setInlineError(msg);
        onErrorToast(msg);
        return;
      }

      setComment("");
      setConsistencyWarning(null);
      setRewriteSuggestion(null);
      onReviewSubmitted(
        `Saved ${month} check-in for ${selectedEmployee?.name ?? "employee"}.`
      );
    } catch {
      const msg = "Network error while saving review.";
      setInlineError(msg);
      onErrorToast(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInlineError(null);

    const trimmed = comment.trim();
    if (!selectedEmployeeId) {
      setInlineError("Please choose an employee.");
      return;
    }
    if (trimmed.length < 3) {
      setInlineError("Please add a brief comment (at least 3 characters).");
      return;
    }

    setCheckingConsistency(true);
    try {
      const res = await fetch("/api/ai/consistency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment: trimmed,
        }),
      });

      if (res.ok) {
        const check = (await res.json()) as ConsistencyWarning;
        if (!check.consistent) {
          setConsistencyWarning(check);
          return;
        }
      }
    } catch {
      // Proceed to save if AI check is unavailable.
    } finally {
      setCheckingConsistency(false);
    }

    await saveReview(null);
  }

  async function handleSuggestRewrite() {
    setInlineError(null);
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setInlineError("Write a short draft comment first.");
      return;
    }

    setRewriting(true);
    setRewriteSuggestion(null);
    try {
      const res = await fetch("/api/ai/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment: trimmed,
        }),
      });
      const data = (await res.json()) as RewriteSuggestion & { error?: string };
      if (!res.ok) {
        setInlineError(data.error || "Could not generate suggestion.");
        return;
      }
      setRewriteSuggestion(data);
    } catch {
      setInlineError("Feedback helper is unavailable right now.");
    } finally {
      setRewriting(false);
    }
  }

  const busy = submitting || checkingConsistency;

  return (
    <section className="card-surface p-6 sm:p-8">
      <h2
        className="text-base font-semibold"
        style={{ color: "var(--text)" }}
      >
        New review
      </h2>

      <form onSubmit={handleSubmit} className="mt-5 space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="employee-search"
              className="block text-[13px] font-medium"
              style={{ color: "var(--text-muted)" }}
            >
              Find employee
            </label>
            <input
              id="employee-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or department..."
              className="control-input mt-1.5 w-full px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="employee"
              className="block text-[13px] font-medium"
              style={{ color: "var(--text-muted)" }}
            >
              Employee
            </label>
            <select
              id="employee"
              value={selectedEmployeeId}
              onChange={(e) => {
                setInlineError(null);
                setConsistencyWarning(null);
                onEmployeeChange(e.target.value);
              }}
              className="control-input mt-1.5 w-full px-3 text-sm"
            >
              <option value="">Select an employee...</option>
              {filteredEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.department})
                  {emp.reviewed ? " — Reviewed" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedEmployee?.reviewed && (
          <p
            className="px-3.5 py-2.5 text-[13px]"
            style={{
              backgroundColor: "var(--warn-bg)",
              borderLeft: "3px solid var(--warn-border)",
              color: "var(--warn-text)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {selectedEmployee.name} already has a review for {month}.
          </p>
        )}

        <div
          className="divide-y"
          style={{
            borderTop: "1px solid var(--border)",
            borderBottom: "1px solid var(--border)",
            borderColor: "var(--border)",
          }}
        >
          <ScoreRow
            id="output-quality"
            label="Output quality"
            hint="Quality and accuracy of work"
            value={outputQuality}
            onChange={(v) => {
              setOutputQuality(v);
              setConsistencyWarning(null);
            }}
          />
          <ScoreRow
            id="attendance"
            label="Attendance"
            hint="Punctuality and availability"
            value={attendance}
            onChange={(v) => {
              setAttendance(v);
              setConsistencyWarning(null);
            }}
          />
          <ScoreRow
            id="teamwork"
            label="Teamwork"
            hint="Collaboration and communication"
            value={teamwork}
            onChange={(v) => {
              setTeamwork(v);
              setConsistencyWarning(null);
            }}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="comment"
              className="block text-[13px] font-medium"
              style={{ color: "var(--text-muted)" }}
            >
              Comment
            </label>
            <button
              type="button"
              onClick={handleSuggestRewrite}
              disabled={rewriting || comment.trim().length < 3}
              className="btn-ghost text-xs"
              style={{ color: "var(--accent)" }}
            >
              {rewriting ? "Drafting..." : "Help me make this more specific"}
            </button>
          </div>

          <textarea
            id="comment"
            rows={4}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              setConsistencyWarning(null);
            }}
            placeholder="Share concrete observations from this month..."
            className="mt-1.5 w-full p-3 text-sm transition-colors focus:outline-none"
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--radius-control)",
              color: "var(--text)",
            }}
          />
          <p
            className="tabular-nums mt-1 text-right text-xs"
            style={{ color: "var(--text-faint)" }}
          >
            {comment.trim().length} / 2000
          </p>

          {rewriteSuggestion && (
            <div
              aria-live="polite"
              className="mt-2.5 p-3.5 text-sm"
              style={{
                backgroundColor: "var(--surface-subtle)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-control)",
              }}
            >
              {rewriteSuggestion.rewrite ? (
                <>
                  <p
                    className="text-xs font-medium"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Suggested rewrite — {rewriteSuggestion.reason}
                  </p>
                  <p className="mt-1.5 text-sm" style={{ color: "var(--text)" }}>
                    {rewriteSuggestion.rewrite}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setComment(rewriteSuggestion.rewrite);
                        setRewriteSuggestion(null);
                      }}
                      className="btn-primary h-8 px-3 text-xs"
                    >
                      Use suggestion
                    </button>
                    <button
                      type="button"
                      onClick={() => setRewriteSuggestion(null)}
                      className="btn-secondary h-8 px-3 text-xs"
                    >
                      Ignore
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--text-muted)" }}>
                    {rewriteSuggestion.reason || "Your comment looks specific."}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRewriteSuggestion(null)}
                    className="btn-ghost h-7 text-xs"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {consistencyWarning && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 text-sm"
            style={{
              backgroundColor: "var(--warn-bg)",
              border: "1px solid var(--border)",
              borderLeft: "3px solid var(--warn-border)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-sm font-semibold"
                style={{ color: "var(--warn-text)" }}
              >
                Scores and comment don&apos;t quite match
              </p>
              <span
                className="px-2 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--surface)",
                  color: "var(--text-muted)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-pill)",
                }}
              >
                AI check
              </span>
            </div>
            <p className="mt-1.5 text-[13px]" style={{ color: "var(--text)" }}>
              {consistencyWarning.issue}
            </p>
            {consistencyWarning.suggestion && (
              <p
                className="mt-1 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                {consistencyWarning.suggestion}
              </p>
            )}
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConsistencyWarning(null)}
                className="btn-secondary"
              >
                Edit review
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void saveReview(consistencyWarning)}
                className="btn-primary"
                style={{ backgroundColor: "var(--warn-border)" }}
              >
                {submitting ? "Saving..." : "Submit anyway"}
              </button>
            </div>
          </div>
        )}

        {inlineError && (
          <p
            role="alert"
            className="px-3.5 py-2.5 text-[13px]"
            style={{
              backgroundColor: "var(--error-bg)",
              border: "1px solid var(--error-border)",
              color: "var(--error-text)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {inlineError}
          </p>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={busy} className="btn-primary">
            {busy && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
            )}
            {checkingConsistency
              ? "Checking..."
              : submitting
              ? "Saving..."
              : "Submit review"}
          </button>
        </div>
      </form>
    </section>
  );
}
