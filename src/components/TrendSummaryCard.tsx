"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bot, RefreshCw } from "lucide-react";
import { fadeRise } from "@/lib/motion";

interface TrendSummaryData {
  summary: string | null;
  actions: string[];
  created_at?: string;
  cached: boolean;
  fallback?: boolean;
  fallbackReason?: string;
}

function formatGeneratedAt(iso?: string): string {
  if (!iso) return "Generated from your last 3 reviews";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Generated from your last 3 reviews";
  return `Last generated ${date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  })}`;
}

export default function TrendSummaryCard({
  employeeId,
  hasReviews,
  latestReviewSignature,
}: {
  employeeId: string;
  hasReviews: boolean;
  latestReviewSignature?: string;
}) {
  const [data, setData] = useState<TrendSummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>(
    {}
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`crystal_actions_${employeeId}`);
      if (saved) setCheckedActions(JSON.parse(saved));
    } catch {
      // Ignore storage errors.
    }
  }, [employeeId]);

  const loadSummary = useCallback(async (refresh = false) => {
    setLoading(true);
    setError(false);
    try {
      const url = refresh ? "/api/ai/summary?refresh=1" : "/api/ai/summary";
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        return;
      }
      if (!res.ok) {
        setData(null);
        setError(true);
        return;
      }
      const json = (await res.json()) as TrendSummaryData;
      setData(json);
    } catch {
      setData(null);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasReviews) {
      setData(null);
      return;
    }
    void loadSummary(false);
  }, [hasReviews, latestReviewSignature, loadSummary]);

  function toggleAction(action: string) {
    setCheckedActions((prev) => {
      const next = { ...prev, [action]: !prev[action] };
      try {
        localStorage.setItem(
          `crystal_actions_${employeeId}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }

  if (!hasReviews) return null;

  return (
    <section className="card-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{
              backgroundColor: "var(--accent-tint)",
              color: "var(--accent)",
            }}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              className="text-base font-semibold"
              style={{ color: "var(--text)" }}
            >
              AI Performance Summary
            </h2>
            <p className="text-xs" style={{ color: "var(--text-faint)" }}>
              AI-generated summary (not official manager feedback) ·{" "}
              {formatGeneratedAt(data?.created_at)}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadSummary(true)}
          className="btn-secondary h-8 px-3 text-xs"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {loading ? "Refreshing..." : "Regenerate"}
        </button>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2.5" aria-label="Loading trend summary">
          <div className="skeleton-shimmer h-4 w-full" />
          <div className="skeleton-shimmer h-4 w-5/6" />
          <div className="skeleton-shimmer mt-3 h-3.5 w-2/3" />
        </div>
      ) : data?.summary ? (
        <motion.div
          variants={fadeRise}
          initial="hidden"
          animate="visible"
          className="mt-4 space-y-4"
        >
          <p
            className="text-[15px] leading-relaxed"
            style={{ color: "var(--text)" }}
          >
            {data.summary}
          </p>

          {data.fallback && data.fallbackReason && (
            <p className="text-xs" style={{ color: "var(--warn-text)" }}>
              AI summary fallback: {data.fallbackReason}
            </p>
          )}

          {data.actions.length > 0 && (
            <ul className="space-y-2">
              {data.actions.map((action, i) => {
                const checked = Boolean(checkedActions[action]);
                return (
                  <li key={i}>
                    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAction(action)}
                        className="mt-1 h-4 w-4 rounded accent-teal-700"
                      />
                      <span
                        className={checked ? "line-through opacity-60" : ""}
                        style={{ color: "var(--text-muted)" }}
                      >
                        {action}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span style={{ color: "var(--text-muted)" }}>
            {error
              ? "Could not load your summary."
              : "Trend summary is unavailable right now."}
          </span>
          <button
            type="button"
            onClick={() => void loadSummary(false)}
            className="btn-secondary h-8 px-3 text-xs"
          >
            Try again
          </button>
        </div>
      )}
    </section>
  );
}
