"use client";

import { useEffect, useState } from "react";
import ScoreBadge from "./ScoreBadge";

interface HistoryReview {
  id: string;
  month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  reviewer_name: string;
}

function formatMonth(monthDate: string): string {
  const [y, m] = monthDate.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return monthDate;
  return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export default function EmployeeHistoryPanel({
  employeeId,
  employeeName,
  refreshKey,
}: {
  employeeId: string;
  employeeName?: string;
  refreshKey?: number;
}) {
  const [reviews, setReviews] = useState<HistoryReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!employeeId) {
      setReviews([]);
      return;
    }

    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/reviews?employee_id=${encodeURIComponent(employeeId)}`,
          { cache: "no-store" }
        );
        if (res.status === 401) {
          window.location.href = "/login?expired=1";
          return;
        }
        const data = (await res.json()) as {
          reviews?: HistoryReview[];
          error?: string;
        };
        if (!res.ok) {
          if (!cancelled) {
            setReviews([]);
            setError(data.error || "Could not load history.");
          }
          return;
        }
        if (!cancelled) setReviews(data.reviews ?? []);
      } catch {
        if (!cancelled) {
          setReviews([]);
          setError("Network error loading history.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [employeeId, refreshKey]);

  return (
    <section className="card-surface p-6">
      <h2 className="text-base font-semibold" style={{ color: "var(--text)" }}>
        Previous history
      </h2>
      <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
        {employeeName ? `Past check-ins for ${employeeName}` : "Select an employee"}
      </p>

      {loading ? (
        <div className="mt-4 space-y-2.5">
          <div className="skeleton-shimmer h-14 w-full" />
          <div className="skeleton-shimmer h-14 w-full" />
        </div>
      ) : error ? (
        <p className="mt-3 text-xs" style={{ color: "var(--error-text)" }}>
          {error}
        </p>
      ) : reviews.length === 0 ? (
        <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>
          No previous reviews recorded for this employee.
        </p>
      ) : (
        <ul
          className="mt-4 max-h-80 divide-y overflow-y-auto pr-1"
          style={{ borderColor: "var(--border)" }}
        >
          {reviews.map((r) => {
            const avg = (r.output_quality + r.attendance + r.teamwork) / 3;
            return (
              <li
                key={r.id}
                style={{ borderColor: "var(--border)" }}
                className="py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: "var(--text)" }}
                  >
                    {formatMonth(r.month)}
                  </span>
                  <ScoreBadge label="Avg" score={avg} />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <ScoreBadge label="Out" score={r.output_quality} />
                  <ScoreBadge label="Att" score={r.attendance} />
                  <ScoreBadge label="Team" score={r.teamwork} />
                </div>
                <p
                  className="mt-2 text-xs leading-relaxed"
                  style={{ color: "var(--text-muted)" }}
                >
                  {r.comment}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
