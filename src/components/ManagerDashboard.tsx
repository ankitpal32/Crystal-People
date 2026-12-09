"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  LayoutDashboard,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import ReviewForm from "./ReviewForm";
import UnreviewedList, { type EmployeeStatus } from "./UnreviewedList";
import HrQuestionBox from "./HrQuestionBox";
import EmployeeHistoryPanel from "./EmployeeHistoryPanel";
import CountUp from "./CountUp";
import Avatar from "./Avatar";
import ScoreBadge from "./ScoreBadge";
import type { DimensionAverage } from "./TeamOverviewChart";
import { EASE_OUT, staggerContainer, staggerItem } from "@/lib/motion";
import { useSupabaseRealtimeSync } from "@/lib/use-realtime";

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

type ManagerTab = "overview" | "new-review" | "assistant";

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

export default function ManagerDashboard({
  managerName,
}: {
  managerName: string;
}) {
  const [activeTab, setActiveTab] = useState<ManagerTab>("overview");
  const [month, setMonth] = useState(getCurrentMonth);
  const [monthDirection, setMonthDirection] = useState(1);
  const [employees, setEmployees] = useState<EmployeeStatus[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [formFocusTrigger, setFormFocusTrigger] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [dirSearch, setDirSearch] = useState("");
  const [dirFilter, setDirFilter] = useState<"all" | "pending" | "reviewed">(
    "all"
  );

  const fetchEmployees = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(
        `/api/employees?month=${encodeURIComponent(targetMonth)}`,
        { cache: "no-store" }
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
        setEmployees([]);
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
      setEmployees([]);
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEmployees(month);
  }, [month, fetchEmployees]);

  useSupabaseRealtimeSync("manager-sync", ["employees", "reviews"], () => {
    void fetchEmployees(month);
  });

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

  const filteredDirectory = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (dirFilter === "pending" && e.reviewed) return false;
      if (dirFilter === "reviewed" && !e.reviewed) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
      );
    });
  }, [employees, dirSearch, dirFilter]);

  const monthLabel = formatMonthLabel(month);
  const firstName = managerName.split(" ")[0];

  const navItems: Array<{
    id: ManagerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "new-review", label: "New review", icon: ClipboardCheck },
    { id: "assistant", label: "AI assistant", icon: Bot },
  ];

  function openReviewFor(employeeId: string) {
    setSelectedEmployeeId(employeeId);
    setActiveTab("new-review");
    setFormFocusTrigger((t) => t + 1);
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <CommandPalette
        employees={employees}
        onSelectEmployee={(id) => openReviewFor(id)}
        onShiftMonth={handleShiftMonth}
        onResetMonth={() => setMonth(getCurrentMonth())}
        onFocusReviewForm={() => {
          setActiveTab("new-review");
          setFormFocusTrigger((t) => t + 1);
        }}
      />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Sidebar navigation */}
        <aside className="lg:sticky lg:top-20 lg:w-56 lg:shrink-0">
          <nav
            aria-label="Manager sections"
            className="card-surface flex gap-1 overflow-x-auto p-1.5 lg:flex-col lg:p-2"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: active
                      ? "var(--accent-tint)"
                      : "transparent",
                    color: active
                      ? "var(--accent-tint-text)"
                      : "var(--text-muted)",
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.id === "new-review" && stats.pendingCount > 0 && (
                    <span
                      className="tabular-nums ml-auto px-1.5 py-0.5 text-[11px]"
                      style={{
                        borderRadius: "var(--radius-pill)",
                        backgroundColor: "var(--surface)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {stats.pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main workspace */}
        <main className="min-w-0 flex-1 space-y-6">
          {/* Welcome + Month Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="page-title" style={{ color: "var(--text)" }}>
                Welcome back, {firstName}
              </h1>
              <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
                Performance check-ins for {monthLabel}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => handleShiftMonth(-1)}
                aria-label="Previous month"
                className="btn-secondary h-9 w-9 px-0"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </motion.button>
              <span
                className="min-w-[136px] text-center text-sm font-medium"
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
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </motion.button>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${month}-${activeTab}`}
              initial={{ opacity: 0, x: monthDirection * 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -monthDirection * 10 }}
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

              {/* 4 Stat cards */}
              <motion.section
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4"
              >
                <motion.div variants={staggerItem} className="card-surface p-5">
                  <div className="flex items-center justify-between">
                    <p
                      className="text-xs font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Total employees
                    </p>
                    <Users
                      className="h-4 w-4"
                      style={{ color: "var(--accent)" }}
                      aria-hidden="true"
                    />
                  </div>
                  {loading ? (
                    <div className="skeleton-shimmer mt-2 h-7 w-14" />
                  ) : (
                    <p
                      className="tabular-nums mt-2 text-2xl font-semibold"
                      style={{ color: "var(--text)" }}
                    >
                      <CountUp value={stats.total} />
                    </p>
                  )}
                </motion.div>

                <motion.div variants={staggerItem} className="card-surface p-5">
                  <div className="flex items-center justify-between">
                    <p
                      className="text-xs font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Reviews completed
                    </p>
                    <CheckCircle2
                      className="h-4 w-4"
                      style={{ color: "var(--score-high-text)" }}
                      aria-hidden="true"
                    />
                  </div>
                  {loading ? (
                    <div className="skeleton-shimmer mt-2 h-7 w-16" />
                  ) : (
                    <>
                      <p
                        className="tabular-nums mt-2 text-2xl font-semibold"
                        style={{ color: "var(--text)" }}
                      >
                        <CountUp value={stats.reviewedCount} />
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
                  <div className="flex items-center justify-between">
                    <p
                      className="text-xs font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Pending reviews
                    </p>
                    <Clock
                      className="h-4 w-4"
                      style={{ color: "var(--warn-border)" }}
                      aria-hidden="true"
                    />
                  </div>
                  {loading ? (
                    <div className="skeleton-shimmer mt-2 h-7 w-12" />
                  ) : (
                    <p
                      className="tabular-nums mt-2 text-2xl font-semibold"
                      style={{ color: "var(--text)" }}
                    >
                      <CountUp value={stats.pendingCount} />
                    </p>
                  )}
                </motion.div>

                <motion.div variants={staggerItem} className="card-surface p-5">
                  <div className="flex items-center justify-between">
                    <p
                      className="text-xs font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Average performance
                    </p>
                    <TrendingUp
                      className="h-4 w-4"
                      style={{ color: "var(--accent)" }}
                      aria-hidden="true"
                    />
                  </div>
                  {loading ? (
                    <div className="skeleton-shimmer mt-2 h-7 w-14" />
                  ) : (
                    <p
                      className="tabular-nums mt-2 text-2xl font-semibold"
                      style={{ color: "var(--text)" }}
                    >
                      {stats.teamAvg > 0 ? (
                        <>
                          <CountUp value={stats.teamAvg} decimals={1} />
                          <span
                            className="ml-1 text-xs font-normal"
                            style={{ color: "var(--text-faint)" }}
                          >
                            / 5
                          </span>
                        </>
                      ) : (
                        "—"
                      )}
                    </p>
                  )}
                </motion.div>
              </motion.section>

              {activeTab === "overview" && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
                  {/* Employee Directory */}
                  <section className="card-surface p-6 xl:col-span-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2
                        className="text-base font-semibold"
                        style={{ color: "var(--text)" }}
                      >
                        Team directory
                      </h2>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
                            style={{ color: "var(--text-faint)" }}
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={dirSearch}
                            onChange={(e) => setDirSearch(e.target.value)}
                            placeholder="Search name or dept..."
                            aria-label="Search employees"
                            className="control-input h-8 w-44 pr-2.5 pl-8 text-xs sm:w-52"
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          {(
                            [
                              { id: "all", label: "All" },
                              { id: "pending", label: "Pending" },
                              { id: "reviewed", label: "Reviewed" },
                            ] as const
                          ).map((f) => {
                            const active = dirFilter === f.id;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => setDirFilter(f.id)}
                                className="px-2.5 py-1 text-xs font-medium transition-colors"
                                style={{
                                  borderRadius: "var(--radius-pill)",
                                  backgroundColor: active
                                    ? "var(--accent)"
                                    : "var(--surface-subtle)",
                                  color: active
                                    ? "#ffffff"
                                    : "var(--text-muted)",
                                }}
                              >
                                {f.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {loading ? (
                      <div className="mt-4 space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div key={i} className="skeleton-shimmer h-12 w-full" />
                        ))}
                      </div>
                    ) : filteredDirectory.length === 0 ? (
                      <p
                        className="mt-4 text-sm"
                        style={{ color: "var(--text-muted)" }}
                      >
                        No employees match your filter.
                      </p>
                    ) : (
                      <ul
                        className="mt-4 divide-y"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {filteredDirectory.map((emp) => {
                          const avg = emp.review
                            ? (emp.review.output_quality +
                                emp.review.attendance +
                                emp.review.teamwork) /
                              3
                            : null;

                          return (
                            <li
                              key={emp.id}
                              style={{ borderColor: "var(--border)" }}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Avatar name={emp.name} size="md" />
                                <div className="min-w-0">
                                  <p
                                    className="truncate text-sm font-medium"
                                    title={emp.name}
                                    style={{ color: "var(--text)" }}
                                  >
                                    {emp.name}
                                  </p>
                                  <p
                                    className="truncate text-xs"
                                    style={{ color: "var(--text-muted)" }}
                                  >
                                    {emp.department} · Employee
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5">
                                {avg !== null ? (
                                  <ScoreBadge score={avg} />
                                ) : (
                                  <span
                                    className="px-2.5 py-0.5 text-xs font-medium"
                                    style={{
                                      borderRadius: "var(--radius-pill)",
                                      backgroundColor: "var(--warn-bg)",
                                      color: "var(--warn-text)",
                                    }}
                                  >
                                    Pending
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={() => openReviewFor(emp.id)}
                                  className={
                                    emp.reviewed
                                      ? "btn-secondary h-8 px-3 text-xs"
                                      : "btn-primary h-8 px-3 text-xs"
                                  }
                                >
                                  {emp.reviewed ? "View / Form" : "Review"}
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>

                  <div className="space-y-6 xl:col-span-4">
                    <TeamOverviewChart
                      data={stats.dimensions}
                      loading={loading}
                    />
                    <UnreviewedList
                      monthLabel={monthLabel}
                      employees={employees}
                      selectedEmployeeId={selectedEmployeeId}
                      loading={loading}
                      onSelectEmployee={(id) => openReviewFor(id)}
                    />
                  </div>

                  {/* Previously submitted reviews for the selected month */}
                  <section className="card-surface p-6 xl:col-span-12">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2
                          className="text-base font-semibold"
                          style={{ color: "var(--text)" }}
                        >
                          Submitted reviews ({monthLabel})
                        </h2>
                        <p
                          className="text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          Saved in Supabase for {monthLabel}
                        </p>
                      </div>
                      <span
                        className="tabular-nums px-2.5 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: "var(--surface-subtle)",
                          color: "var(--text-muted)",
                          borderRadius: "var(--radius-pill)",
                        }}
                      >
                        {employees.filter((e) => e.reviewed).length} submitted
                      </span>
                    </div>

                    {loading ? (
                      <div className="mt-4 space-y-3">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="skeleton-shimmer h-16 w-full" />
                        ))}
                      </div>
                    ) : employees.filter((e) => e.reviewed && e.review).length ===
                      0 ? (
                      <p
                        className="mt-4 text-sm"
                        style={{ color: "var(--text-muted)" }}
                      >
                        No reviews submitted yet for {monthLabel}.
                      </p>
                    ) : (
                      <ul
                        className="mt-4 divide-y"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {employees
                          .filter((e) => e.reviewed && e.review)
                          .map((emp) => {
                            const r = emp.review!;
                            const avg =
                              (r.output_quality + r.attendance + r.teamwork) /
                              3;
                            return (
                              <li
                                key={r.id}
                                style={{ borderColor: "var(--border)" }}
                                className="py-4 first:pt-0 last:pb-0"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <Avatar name={emp.name} />
                                    <div>
                                      <p
                                        className="text-sm font-medium"
                                        style={{ color: "var(--text)" }}
                                      >
                                        {emp.name}
                                      </p>
                                      <p
                                        className="text-xs"
                                        style={{ color: "var(--text-muted)" }}
                                      >
                                        {emp.department}
                                        {r.created_at &&
                                          ` · ${new Date(
                                            r.created_at
                                          ).toLocaleDateString("en-IN", {
                                            day: "numeric",
                                            month: "short",
                                          })}`}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <ScoreBadge
                                      label="Output"
                                      score={r.output_quality}
                                    />
                                    <ScoreBadge
                                      label="Attendance"
                                      score={r.attendance}
                                    />
                                    <ScoreBadge
                                      label="Teamwork"
                                      score={r.teamwork}
                                    />
                                    <ScoreBadge label="Avg" score={avg} />
                                  </div>
                                </div>

                                {r.comment && (
                                  <p
                                    className="mt-2.5 text-sm leading-relaxed"
                                    style={{ color: "var(--text)" }}
                                  >
                                    {r.comment}
                                  </p>
                                )}

                                {r.ai_flag && r.ai_flag.consistent === false && (
                                  <p
                                    className="mt-2 inline-block px-2.5 py-1 text-xs"
                                    style={{
                                      backgroundColor: "var(--warn-bg)",
                                      color: "var(--warn-text)",
                                      borderRadius: "var(--radius-control)",
                                    }}
                                  >
                                    AI flag: {r.ai_flag.issue}
                                  </p>
                                )}
                              </li>
                            );
                          })}
                      </ul>
                    )}
                  </section>
                </div>
              )}

              {activeTab === "new-review" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-8">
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

                  <div className="space-y-6 lg:col-span-4">
                    <EmployeeHistoryPanel
                      employeeId={selectedEmployeeId}
                      employeeName={
                        employees.find((e) => e.id === selectedEmployeeId)?.name
                      }
                      refreshKey={employees.filter((e) => e.reviewed).length}
                    />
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
                </div>
              )}

              {activeTab === "assistant" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-8">
                    <HrQuestionBox />
                  </div>
                  <div className="lg:col-span-4">
                    <TeamOverviewChart
                      data={stats.dimensions}
                      loading={loading}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
