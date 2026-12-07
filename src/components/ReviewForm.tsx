"use client";

import { useState } from "react";
import type { EmployeeStatus } from "./UnreviewedList";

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
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  async function saveReview(aiFlag: unknown = null) {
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
          comment: trimmed,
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
      onReviewSubmitted();
    } catch {
      setError("Network error while saving review.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Phase 4 will run the AI consistency check here before calling saveReview().
    await saveReview(null);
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
            onChange={setOutputQuality}
          />
          <ScorePicker
            label="Attendance"
            value={attendance}
            onChange={setAttendance}
          />
          <ScorePicker
            label="Teamwork"
            value={teamwork}
            onChange={setTeamwork}
          />
        </div>

        <div>
          <label
            htmlFor="comment"
            className="block text-sm font-medium text-slate-700"
          >
            Manager comment
          </label>
          <textarea
            id="comment"
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Specific observations on deliverables, reliability, and collaboration..."
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            {comment.trim().length} / 2000 characters
          </p>
        </div>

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
            disabled={submitting}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Submit review"}
          </button>
        </div>
      </form>
    </section>
  );
}
