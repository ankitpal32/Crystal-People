"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import ReviewForm from "./ReviewForm";
import UnreviewedList, { type EmployeeStatus } from "./UnreviewedList";
import HrQuestionBox from "./HrQuestionBox";
import CountUp from "./CountUp";
import type { DimensionAverage } from "./TeamOverviewChart";
import { EASE_OUT, staggerContainer, staggerItem } from "@/lib/motion";

const CommandPalette = dynamic(() => import("./CommandPalette"), {
  ssr: false,
});

const TeamOverviewChart = dynamic(() => import("./TeamOverviewChart"), {
  ssr: false,
  loading: () => (
    <div className="card-surface p-6">
      <div className="skeleton-shimmer h-44 w-full" />
    </div>
  ),
});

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
  const [monthDirection, setMonthDirection] = useState(1);
  const [employees, setEmployees] = useState<EmployeeStatus[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [formFocusTrigger, setFormFocusTrigger] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchEmployees = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(
        `/api/employees?month=${encodeURIComponent(targetMonth)}`
      );
      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        return;
      }
      const data = (await res.json()) as {
        employees?: EmployeeStatus[];
        error?: string;
      };
      if (!res.ok) {
        const msg = data.error || "Failed to load team status.";
        setLoadError(msg);
        toast.error(msg);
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
      const msg = "Could not load team status. Try again?";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEmployees(month);
  }, [month, fetchEmployees]);

  const handleShiftMonth = useCallback((delta: number) => {
    setMonthDirection(delta);
    setMonth((m) => shiftMonth(m, delta));
  }, []);

  const handleUndoReview = useCallback(
    async (reviewId: string) => {
      try {
        const res = await fetch(
          `/api/reviews?id=${encodeURIComponent(reviewId)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          toast.error("Could not undo review.");
          return;
        }
        toast.success("Review undone.");
        void fetchEmployees(month);
      } catch {
        toast.error("Network error while undoing.");
      }
    },
    [fetchEmployees, month]
  );

  const stats = useMemo(() => {
    const total = employees.length || 20;
    const reviewedList = employees.filter((e) => e.reviewed && e.review);
    const reviewedCount = reviewedList.length;
    const pendingCount = Math.max(0, total - reviewedCount);
    const progressPct = total > 0 ? (reviewedCount / total) * 100 : 0;

    let teamAvg = 0;
    let outSum = 0;
    let attSum = 0;
    let teamSum = 0;

    if (reviewedList.length > 0) {
      for (const e of reviewedList) {
        const r = e.review!;
        outSum += r.output_quality;
        attSum += r.attendance;
        teamSum += r.teamwork;
      }
      const n = reviewedList.length;
      teamAvg = (outSum + attSum + teamSum) / (n * 3);
      return {
        total,
        reviewedCount,
        pendingCount,
        progressPct,
        teamAvg,
        dimensions: [
          { dimension: "Output", average: Number((outSum / n).toFixed(2)) },
          { dimension: "Attendance", average: Number((attSum / n).toFixed(2)) },
          { dimension: "Teamwork", average: Number((teamSum / n).toFixed(2)) },
        ] as DimensionAverage[],
      };
    }

    return {
      total,
      reviewedCount,
      pendingCount,
      progressPct,
      teamAvg: 0,
      dimensions: [
        { dimension: "Output", average: 0 },
        { dimension: "Attendance", average: 0 },
        { dimension: "Teamwork", average: 0 },
      ] as DimensionAverage[],
    };
  }, [employees]);

  const monthLabel = formatMonthLabel(month);

  return (
    <main className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6">
      <CommandPalette
        employees={employees}
        onSelectEmployee={setSelectedEmployeeId}
        onShiftMonth={handleShiftMonth}
        onResetMonth={() => setMonth(getCurrentMonth())}
        onFocusReviewForm={() => setFormFocusTrigger((t) => t + 1)}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title" style={{ color: "var(--text)" }}>
          Reviews
        </h1>

        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => handleShiftMonth(-1)}
            aria-label="Previous month"
            className="btn-secondary h-9 w-9 px-0"
          >
            &larr;
          </motion.button>
          <span
            className="min-w-[140px] text-center text-sm font-medium"
            style={{ color: "var(--text)" }}
          >
            {monthLabel}
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => handleShiftMonth(1)}
            aria-label="Next month"
            className="btn-secondary h-9 w-9 px-0"
          >
            &rarr;
          </motion.button>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={month}
          initial={{ opacity: 0, x: monthDirection * 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -monthDirection * 12 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          className="space-y-6"
        >
          {loadError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              style={{
                backgroundColor: "var(--error-bg)",
                border: "1px solid var(--error-border)",
                color: "var(--error-text)",
                borderRadius: "var(--radius-control)",
              }}
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void fetchEmployees(month)}
                className="btn-secondary h-8 px-3 text-xs"
              >
                Try again
              </button>
            </div>
          )}

          <motion.section
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:grid-cols-3"
          >
            <motion.div variants={staggerItem} className="card-surface p-5">
              <p
                className="text-xs font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                Reviewed this month
              </p>
              {loading ? (
                <div className="skeleton-shimmer mt-2 h-7 w-20" />
              ) : (
                <>
                  <p
                    className="tabular-nums mt-1 text-2xl font-semibold"
                    style={{ color: "var(--text)" }}
                  >
                    <CountUp value={stats.reviewedCount} /> / {stats.total}
                  </p>
                  <div
                    className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--surface-subtle)" }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${stats.progressPct}%` }}
                      transition={{ duration: 0.3, ease: EASE_OUT }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: "var(--accent)" }}
                    />
                  </div>
                </>
              )}
            </motion.div>

            <motion.div variants={staggerItem} className="card-surface p-5">
              <p
                className="text-xs font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                Still pending
              </p>
              {loading ? (
                <div className="skeleton-shimmer mt-2 h-7 w-12" />
              ) : (
                <p
                  className="tabular-nums mt-1 text-2xl font-semibold"
                  style={{ color: "var(--text)" }}
                >
                  <CountUp value={stats.pendingCount} />
                </p>
              )}
            </motion.div>

            <motion.div variants={staggerItem} className="card-surface p-5">
              <p
                className="text-xs font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                Team average
              </p>
              {loading ? (
                <div className="skeleton-shimmer mt-2 h-7 w-14" />
              ) : (
                <p
                  className="tabular-nums mt-1 text-2xl font-semibold"
                  style={{ color: "var(--text)" }}
                >
                  {stats.teamAvg > 0 ? (
                    <CountUp value={stats.teamAvg} decimals={1} />
                  ) : (
                    "—"
                  )}
                </p>
              )}
            </motion.div>
          </motion.section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="order-1 lg:order-none lg:col-span-8 lg:col-start-1">
              <ReviewForm
                month={month}
                employees={employees}
                selectedEmployeeId={selectedEmployeeId}
                formFocusTrigger={formFocusTrigger}
                onEmployeeChange={setSelectedEmployeeId}
                onReviewSubmitted={(reviewId, name) => {
                  toast.success(`Saved ${month} check-in for ${name}.`, {
                    duration: 5000,
                    action: {
                      label: "Undo",
                      onClick: () => void handleUndoReview(reviewId),
                    },
                  });
                  void fetchEmployees(month);
                }}
                onErrorToast={(msg) => toast.error(msg)}
              />
            </div>

            <div className="order-2 lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-1">
              <UnreviewedList
                monthLabel={monthLabel}
                employees={employees}
                selectedEmployeeId={selectedEmployeeId}
                loading={loading}
                onSelectEmployee={(id) => {
                  setSelectedEmployeeId(id);
                  setFormFocusTrigger((t) => t + 1);
                }}
              />
            </div>

            <div className="order-3 lg:order-none lg:col-span-4 lg:col-start-9">
              <TeamOverviewChart data={stats.dimensions} loading={loading} />
            </div>

            <div className="order-4 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-2">
              <HrQuestionBox />
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </main>
  );
}
