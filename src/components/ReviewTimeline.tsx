"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import ScoreBadge from "./ScoreBadge";
import { EASE_OUT, slideDown } from "@/lib/motion";

export interface ReviewItem {
  id: string;
  employee_id: string;
  reviewer_id: string;
  reviewer_name: string;
  month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  created_at: string;
}

type TimelineFilter = "all" | "improved" | "declined";

function formatMonthLabel(monthDate: string): string {
  const [year, month] = monthDate.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthDate;
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffDays = Math.floor(
    (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays <= 0) return "reviewed today";
  if (diffDays === 1) return "reviewed yesterday";
  if (diffDays < 30) return `reviewed ${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  return months === 1 ? "reviewed 1 month ago" : `reviewed ${months} months ago`;
}

export default function ReviewTimeline({
  reviews,
  loading,
}: {
  reviews: ReviewItem[];
  loading: boolean;
}) {
  const [filter, setFilter] = useState<TimelineFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 80%", "end 80%"],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  const enriched = useMemo(() => {
    return reviews.map((review, index) => {
      const prev = reviews[index + 1] ?? null;
      const avg =
        (review.output_quality + review.attendance + review.teamwork) / 3;
      const prevAvg = prev
        ? (prev.output_quality + prev.attendance + prev.teamwork) / 3
        : null;
      const avgDelta = prevAvg !== null ? avg - prevAvg : 0;

      const deltas = prev
        ? [
            {
              label: "Output",
              delta: review.output_quality - prev.output_quality,
            },
            {
              label: "Attendance",
              delta: review.attendance - prev.attendance,
            },
            {
              label: "Teamwork",
              delta: review.teamwork - prev.teamwork,
            },
          ].filter((d) => d.delta !== 0)
        : [];

      return { review, avg, avgDelta, deltas };
    });
  }, [reviews]);

  const filtered = useMemo(() => {
    if (filter === "improved") {
      return enriched.filter((e) => e.avgDelta > 0.05);
    }
    if (filter === "declined") {
      return enriched.filter((e) => e.avgDelta < -0.05);
    }
    return enriched;
  }, [enriched, filter]);

  if (loading) {
    return (
      <section className="space-y-4" aria-label="Loading check-in timeline">
        {[1, 2].map((i) => (
          <div key={i} className="card-surface space-y-3 p-6">
            <div className="skeleton-shimmer h-5 w-36" />
            <div className="flex gap-2">
              <div className="skeleton-shimmer h-6 w-20 rounded-full" />
              <div className="skeleton-shimmer h-6 w-24 rounded-full" />
              <div className="skeleton-shimmer h-6 w-20 rounded-full" />
            </div>
            <div className="skeleton-shimmer h-4 w-full" />
          </div>
        ))}
      </section>
    );
  }

  if (reviews.length === 0) {
    return (
      <section className="card-surface p-6">
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Nothing here yet.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          className="text-base font-semibold"
          style={{ color: "var(--text)" }}
        >
          History
        </h2>

        <div className="flex items-center gap-1.5">
          {(
            [
              { key: "all", label: "All" },
              { key: "improved", label: "Improved" },
              { key: "declined", label: "Declined" },
            ] as const
          ).map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                className="px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  borderRadius: "var(--radius-pill)",
                  backgroundColor: active
                    ? "var(--accent)"
                    : "var(--surface-subtle)",
                  color: active ? "#ffffff" : "var(--text-muted)",
                  border: active
                    ? "1px solid var(--accent)"
                    : "1px solid var(--border)",
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p
          className="card-surface p-5 text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          Nothing matches this filter.
        </p>
      ) : (
        <div ref={timelineRef} className="relative space-y-5 pl-4 sm:pl-6">
          <div
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-0 w-px"
            style={{ backgroundColor: "var(--border)" }}
          />
          <motion.div
            aria-hidden="true"
            style={{
              scaleY: lineScale,
              transformOrigin: "top",
              backgroundColor: "var(--accent)",
            }}
            className="absolute top-2 bottom-2 left-0 w-[2px]"
          />

          {filtered.map(({ review, avg, deltas }) => {
            const expanded = expandedId === review.id;
            const exactDate = new Date(review.created_at).toLocaleDateString(
              "en-IN",
              { day: "numeric", month: "short", year: "numeric" }
            );

            return (
              <motion.article
                key={review.id}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="card-surface relative p-4 sm:p-6"
              >
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0.7 }}
                  whileInView={{ scale: [0.7, 1.25, 1] }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className="absolute -left-[20px] top-6 h-2 w-2 rounded-full sm:-left-[29px] sm:top-7 sm:h-2.5 sm:w-2.5"
                  style={{
                    backgroundColor: "var(--surface)",
                    border: "2px solid var(--accent)",
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    setExpandedId((id) => (id === review.id ? null : review.id))
                  }
                  aria-expanded={expanded}
                  className="w-full text-left focus:outline-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3
                        className="text-base font-semibold"
                        style={{ color: "var(--text)" }}
                      >
                        {formatMonthLabel(review.month)}
                      </h3>
                      <p
                        className="text-xs"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {review.reviewer_name} ·{" "}
                        <span title={exactDate}>
                          {formatRelativeTime(review.created_at)}
                        </span>
                      </p>
                    </div>
                    <ScoreBadge label="Avg" score={avg} />
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <ScoreBadge label="Output" score={review.output_quality} />
                    <ScoreBadge label="Attendance" score={review.attendance} />
                    <ScoreBadge label="Teamwork" score={review.teamwork} />
                  </div>

                  {!expanded && (
                    <p
                      className="mt-3.5 line-clamp-2 break-words text-[15px] leading-relaxed"
                      style={{ color: "var(--text)" }}
                    >
                      {review.comment}
                    </p>
                  )}
                </button>

                <AnimatePresence>
                  {expanded && (
                    <motion.div
                      variants={slideDown}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="overflow-hidden"
                    >
                      <p
                        className="mt-3.5 break-words text-[15px] leading-relaxed"
                        style={{ color: "var(--text)" }}
                      >
                        {review.comment}
                      </p>

                      {deltas.length > 0 && (
                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {deltas.map((d) => (
                            <span
                              key={d.label}
                              className="tabular-nums px-2.5 py-0.5 text-xs font-medium"
                              style={{
                                borderRadius: "var(--radius-pill)",
                                backgroundColor:
                                  d.delta > 0
                                    ? "var(--score-high-bg)"
                                    : "var(--score-low-bg)",
                                color:
                                  d.delta > 0
                                    ? "var(--score-high-text)"
                                    : "var(--score-low-text)",
                              }}
                            >
                              {d.label} {d.delta > 0 ? `+${d.delta}` : d.delta}
                            </span>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
