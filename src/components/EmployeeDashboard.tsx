"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Award, CalendarCheck2, Users } from "lucide-react";
import ReviewTimeline, { type ReviewItem } from "./ReviewTimeline";
import TrendSummaryCard from "./TrendSummaryCard";
import CountUp from "./CountUp";
import ScoreBadge from "./ScoreBadge";
import { EASE_OUT, fadeRise } from "@/lib/motion";
import { useSupabaseRealtimeSync } from "@/lib/use-realtime";

const EmployeeTrendChart = dynamic(() => import("./EmployeeTrendChart"), {
  ssr: false,
  loading: () => (
    <div className="card-surface p-6">
      <div className="skeleton-shimmer h-48 w-full" />
    </div>
  ),
});

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;

  const width = 120;
  const height = 34;
  const pad = 4;
  const min = 1;
  const max = 5;

  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (width - pad * 2);
    const y =
      height - pad - ((v - min) / (max - min)) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const lastPoint = points[points.length - 1].split(",");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-label="Recent average score trend"
      className="overflow-visible"
    >
      <motion.polyline
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(" ")}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
      />
      <circle cx={lastPoint[0]} cy={lastPoint[1]} r="3" fill="var(--accent)" />
    </svg>
  );
}

export default function EmployeeDashboard({
  employeeId,
  employeeName,
  department,
}: {
  employeeId: string;
  employeeName: string;
  department: string;
}) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [liveProfile, setLiveProfile] = useState<{
    name: string;
    department: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [greeting, setGreeting] = useState("Hello");

  useEffect(() => {
    setGreeting(getTimeGreeting());
  }, []);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/reviews", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        return;
      }
      const data = (await res.json()) as {
        reviews?: ReviewItem[];
        employee?: { name: string; department: string } | null;
        error?: string;
      };
      if (!res.ok) {
        setReviews([]);
        setError(data.error || "Could not load reviews.");
        return;
      }
      setReviews(data.reviews ?? []);
      if (data.employee) {
        setLiveProfile(data.employee);
      }
    } catch {
      setReviews([]);
      setError("Network error while loading reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useSupabaseRealtimeSync(
    "employee-sync",
    ["employees", "reviews"],
    () => {
      void loadReviews();
    },
    employeeId
  );

  const summary = useMemo(() => {
    if (reviews.length === 0) return null;
    const avgOf = (r: ReviewItem) =>
      (r.output_quality + r.attendance + r.teamwork) / 3;

    const latestReview = reviews[0];
    const latest = avgOf(latestReview);
    const prev = reviews.length > 1 ? avgOf(reviews[1]) : null;
    const delta = prev !== null ? Number((latest - prev).toFixed(1)) : null;

    const sparkValues = reviews
      .slice(0, 6)
      .reverse()
      .map(avgOf);

    return { latest, latestReview, delta, sparkValues };
  }, [reviews]);

  const displayName = liveProfile?.name || employeeName;
  const displayDepartment = liveProfile?.department || department;
  const firstName = displayName.split(" ")[0];

  return (
    <motion.main
      variants={fadeRise}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6"
    >
      <div>
        <h1 className="page-title" style={{ color: "var(--text)" }}>
          {greeting}, {firstName}
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          {displayName} · {displayDepartment}
        </p>
      </div>

      {error && (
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
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadReviews()}
            className="btn-secondary h-8 px-3 text-xs"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && summary && (
        <>
          {/* Three performance score cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--text-muted)" }}
                >
                  Output Quality
                </p>
                <Award
                  className="h-4 w-4"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span
                  className="tabular-nums text-2xl font-semibold"
                  style={{ color: "var(--text)" }}
                >
                  {summary.latestReview.output_quality}
                  <span
                    className="ml-1 text-xs font-normal"
                    style={{ color: "var(--text-faint)" }}
                  >
                    / 5
                  </span>
                </span>
                <ScoreBadge score={summary.latestReview.output_quality} />
              </div>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--text-muted)" }}
                >
                  Attendance
                </p>
                <CalendarCheck2
                  className="h-4 w-4"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span
                  className="tabular-nums text-2xl font-semibold"
                  style={{ color: "var(--text)" }}
                >
                  {summary.latestReview.attendance}
                  <span
                    className="ml-1 text-xs font-normal"
                    style={{ color: "var(--text-faint)" }}
                  >
                    / 5
                  </span>
                </span>
                <ScoreBadge score={summary.latestReview.attendance} />
              </div>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--text-muted)" }}
                >
                  Teamwork
                </p>
                <Users
                  className="h-4 w-4"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span
                  className="tabular-nums text-2xl font-semibold"
                  style={{ color: "var(--text)" }}
                >
                  {summary.latestReview.teamwork}
                  <span
                    className="ml-1 text-xs font-normal"
                    style={{ color: "var(--text-faint)" }}
                  >
                    / 5
                  </span>
                </span>
                <ScoreBadge score={summary.latestReview.teamwork} />
              </div>
            </div>
          </section>

          <section className="card-surface flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-4">
            <div>
              <p
                className="text-xs font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                Latest average
              </p>
              <p
                className="tabular-nums mt-1 text-3xl font-semibold"
                style={{ color: "var(--text)" }}
              >
                <CountUp value={summary.latest} decimals={1} />
                <span
                  className="ml-1 text-sm font-normal"
                  style={{ color: "var(--text-faint)" }}
                >
                  / 5
                </span>
              </p>
            </div>

            {summary.delta !== null && (
              <span
                className="tabular-nums px-2.5 py-0.5 text-xs font-medium"
                style={{
                  borderRadius: "var(--radius-pill)",
                  backgroundColor:
                    summary.delta > 0
                      ? "var(--score-high-bg)"
                      : summary.delta < 0
                      ? "var(--score-low-bg)"
                      : "var(--surface-subtle)",
                  color:
                    summary.delta > 0
                      ? "var(--score-high-text)"
                      : summary.delta < 0
                      ? "var(--score-low-text)"
                      : "var(--text-muted)",
                }}
              >
                {summary.delta > 0
                  ? `↑ +${summary.delta.toFixed(1)}`
                  : summary.delta < 0
                  ? `↓ ${summary.delta.toFixed(1)}`
                  : "→ 0.0"}{" "}
                vs last month
              </span>
            )}
          </div>

          <Sparkline values={summary.sparkValues} />
        </section>
        </>
      )}

      <EmployeeTrendChart reviews={reviews} />

      <TrendSummaryCard
        employeeId={employeeId}
        hasReviews={reviews.length > 0}
        latestReviewSignature={
          reviews[0]
            ? `${reviews[0].id}-${reviews[0].output_quality}-${reviews[0].attendance}-${reviews[0].teamwork}-${reviews[0].comment.length}`
            : ""
        }
      />

      <ReviewTimeline reviews={reviews} loading={loading} />
    </motion.main>
  );
}
