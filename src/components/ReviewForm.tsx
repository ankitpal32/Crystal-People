"use client";

import { useState } from "react";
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
  onMonthChange: (month: string) => void;
  onEmployeeChange: (id: string) => void;
  onReviewSubmitted: () => void;
}

function ScorePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-xs text-slate-500">{value} / 5</span>
      </div>
      <div className="mt-1.5 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((score) => {
          const active = value === score;
          return (
            <button
              key={score}
              type="button"
              onClick={() => onChange(score)}
              className={`rounded-md border py-2 text-sm font-medium transition ${
                active
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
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
  onMonthChange,
  onEmployeeChange,
  onReviewSubmitted,
}: ReviewFormProps) {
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
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  async function saveReview(aiFlag: ConsistencyWarning | null) {
    setError(null);
    setSuccess(null);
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
        setError(data.error || "Could not save review.");
        return;
      }

      setSuccess(
        `Saved ${month} check-in for ${selectedEmployee?.name ?? "employee"}.`
      );
      setComment("");
      setConsistencyWarning(null);
      setRewriteSuggestion(null);
      onReviewSubmitted();
    } catch {
      setError("Network error while saving review.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmed = comment.trim();
    if (!selectedEmployeeId) {
      setError("Please choose an employee.");
      return;
    }
    if (!month) {
      setError("Please choose a month.");
      return;
    }
    if (trimmed.length < 3) {
      setError("Please add a brief review comment (at least 3 characters).");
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
      // Fall back to saving directly if consistency check fails.
    } finally {
      setCheckingConsistency(false);
    }

    await saveReview(null);
  }

  async function handleSuggestRewrite() {
    setError(null);
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setError("Write a short draft comment first so we can suggest improvements.");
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
        setError(data.error || "Could not generate suggestion.");
        return;
      }
      setRewriteSuggestion(data);
    } catch {
      setError("Feedback helper is unavailable right now.");
    } finally {
      setRewriting(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h1 className="text-base font-semibold text-slate-900">
        Submit monthly check-in
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Score Output Quality, Attendance, and Teamwork from 1 to 5, then add a
        short note.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="employee"
              className="block text-sm font-medium text-slate-700"
            >
              Employee
            </label>
            <select
              id="employee"
              value={selectedEmployeeId}
              onChange={(e) => {
                setError(null);
                setSuccess(null);
                setConsistencyWarning(null);
                onEmployeeChange(e.target.value);
              }}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              <option value="">Select an employee...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.department})
                  {emp.reviewed ? " — Reviewed" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="month"
              className="block text-sm font-medium text-slate-700"
            >
              Month
            </label>
            <input
              id="month"
              type="month"
              value={month}
              onChange={(e) => {
                setError(null);
                setSuccess(null);
                setConsistencyWarning(null);
                onMonthChange(e.target.value);
              }}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        {selectedEmployee?.reviewed && (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {selectedEmployee.name} already has a review recorded for {month}.
            Submitting again will be blocked to prevent duplicates.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <ScorePicker
            label="Output Quality"
            value={outputQuality}
            onChange={(v) => {
              setOutputQuality(v);
              setConsistencyWarning(null);
            }}
          />
          <ScorePicker
            label="Attendance"
            value={attendance}
            onChange={(v) => {
              setAttendance(v);
              setConsistencyWarning(null);
            }}
          />
          <ScorePicker
            label="Teamwork"
            value={teamwork}
            onChange={(v) => {
              setTeamwork(v);
              setConsistencyWarning(null);
            }}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="comment"
              className="block text-sm font-medium text-slate-700"
            >
              Manager comment
            </label>
            <button
              type="button"
              onClick={handleSuggestRewrite}
              disabled={rewriting || comment.trim().length < 3}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 disabled:text-slate-400"
            >
              {rewriting ? "Checking wording..." : "Suggest clearer feedback"}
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
            placeholder="Specific observations on deliverables, reliability, and collaboration..."
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            {comment.trim().length} / 2000 characters
          </p>

          {rewriteSuggestion && (
            <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
              {rewriteSuggestion.rewrite ? (
                <>
                  <p className="text-xs font-medium text-slate-700">
                    Suggested rewrite ({rewriteSuggestion.reason})
                  </p>
                  <p className="mt-1 text-slate-800">
                    {rewriteSuggestion.rewrite}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setComment(rewriteSuggestion.rewrite);
                        setRewriteSuggestion(null);
                      }}
                      className="rounded bg-teal-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-800"
                    >
                      Use suggestion
                    </button>
                    <button
                      type="button"
                      onClick={() => setRewriteSuggestion(null)}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Ignore
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>{rewriteSuggestion.reason || "Your comment looks clear as written."}</span>
                  <button
                    type="button"
                    onClick={() => setRewriteSuggestion(null)}
                    className="ml-3 font-medium text-slate-700 hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {consistencyWarning && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm">
            <p className="font-semibold text-amber-900">
              Possible score-comment mismatch ({consistencyWarning.severity} severity)
            </p>
            <p className="mt-1 text-amber-800">{consistencyWarning.issue}</p>
            {consistencyWarning.suggestion && (
              <p className="mt-1 text-xs text-amber-700">
                Suggestion: {consistencyWarning.suggestion}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConsistencyWarning(null)}
                className="rounded-md border border-amber-400 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                Edit review
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void saveReview(consistencyWarning)}
                className="rounded-md bg-amber-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-900 disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Submit anyway"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {success}
          </p>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting || checkingConsistency}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {checkingConsistency
              ? "Checking consistency..."
              : submitting
              ? "Saving..."
              : "Submit review"}
          </button>
        </div>
      </form>
    </section>
  );
}
