"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ReviewForm from "./ReviewForm";
import UnreviewedList, { type EmployeeStatus } from "./UnreviewedList";
import HrQuestionBox from "./HrQuestionBox";
import Toast, { type ToastMessage } from "./Toast";

function getCurrentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export default function ManagerDashboard() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [employees, setEmployees] = useState<EmployeeStatus[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  const fetchEmployees = useCallback(
    async (targetMonth: string) => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/employees?month=${encodeURIComponent(targetMonth)}`
        );
        const data = (await res.json()) as {
          employees?: EmployeeStatus[];
          error?: string;
        };
        if (!res.ok) {
          showToast("error", data.error || "Failed to load team status.");
          return;
        }
        const list = data.employees ?? [];
        setEmployees(list);

        setSelectedEmployeeId((prev) => {
          if (prev && list.some((e) => e.id === prev)) return prev;
          const firstUnreviewed = list.find((e) => !e.reviewed);
          return firstUnreviewed?.id ?? list[0]?.id ?? "";
        });
      } catch {
        showToast("error", "Network error while loading employees.");
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void fetchEmployees(month);
  }, [month, fetchEmployees]);

  const stats = useMemo(() => {
    const total = employees.length || 20;
    const reviewedList = employees.filter((e) => e.reviewed && e.review);
    const reviewedCount = reviewedList.length;
    const pendingCount = Math.max(0, total - reviewedCount);

    let teamAvg = "—";
    if (reviewedList.length > 0) {
      const sum = reviewedList.reduce((acc, e) => {
        const r = e.review!;
        return acc + (r.output_quality + r.attendance + r.teamwork) / 3;
      }, 0);
      teamAvg = (sum / reviewedList.length).toFixed(1);
    }

    return { total, reviewedCount, pendingCount, teamAvg };
  }, [employees]);

  const monthLabel = formatMonthLabel(month);

  return (
    <main className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1
          className="text-2xl font-semibold tracking-tight"
          style={{ color: "var(--text)" }}
        >
          Reviews
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            aria-label="Previous month"
            className="btn-secondary h-9 w-9 px-0"
          >
            &larr;
          </button>
          <span
            className="min-w-[140px] text-center text-sm font-medium"
            style={{ color: "var(--text)" }}
          >
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            aria-label="Next month"
            className="btn-secondary h-9 w-9 px-0"
          >
            &rarr;
          </button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-5">
          <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            Reviewed this month
          </p>
          {loading ? (
            <div className="skeleton-shimmer mt-2 h-7 w-20" />
          ) : (
            <p
              className="tabular-nums mt-1 text-2xl font-semibold"
              style={{ color: "var(--text)" }}
            >
              {stats.reviewedCount} / {stats.total}
            </p>
          )}
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            Still pending
          </p>
          {loading ? (
            <div className="skeleton-shimmer mt-2 h-7 w-12" />
          ) : (
            <p
              className="tabular-nums mt-1 text-2xl font-semibold"
              style={{ color: "var(--text)" }}
            >
              {stats.pendingCount}
            </p>
          )}
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            Team average
          </p>
          {loading ? (
            <div className="skeleton-shimmer mt-2 h-7 w-14" />
          ) : (
            <p
              className="tabular-nums mt-1 text-2xl font-semibold"
              style={{ color: "var(--text)" }}
            >
              {stats.teamAvg}
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-8">
          <ReviewForm
            month={month}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            onEmployeeChange={setSelectedEmployeeId}
            onReviewSubmitted={(msg) => {
              showToast("success", msg);
              void fetchEmployees(month);
            }}
            onErrorToast={(msg) => showToast("error", msg)}
          />
          <HrQuestionBox />
        </div>

        <div className="lg:col-span-4">
          <UnreviewedList
            monthLabel={monthLabel}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            loading={loading}
            onSelectEmployee={setSelectedEmployeeId}
          />
        </div>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </main>
  );
}
