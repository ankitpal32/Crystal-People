"use client";

import { useEffect, useState } from "react";

interface TrendSummaryData {
  summary: string | null;
  actions: string[];
  cached: boolean;
  fallback?: boolean;
}

export default function TrendSummaryCard({
  hasReviews,
}: {
  hasReviews: boolean;
}) {
  const [data, setData] = useState<TrendSummaryData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hasReviews) return;
    let cancelled = false;

    async function loadSummary() {
      setLoading(true);
      try {
        const res = await fetch("/api/ai/summary");
        if (!res.ok) return;
        const json = (await res.json()) as TrendSummaryData;
        if (!cancelled) setData(json);
      } catch {
        // Keep timeline usable if summary fails.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadSummary();
    return () => {
      cancelled = true;
    };
  }, [hasReviews]);

  if (!hasReviews) return null;

  return (
    <section className="card-surface p-6">
      <div className="flex items-center justify-between gap-2">
        <h2
          className="text-base font-semibold"
          style={{ color: "var(--text)" }}
        >
          Your trend
        </h2>
        <span className="text-xs" style={{ color: "var(--text-faint)" }}>
          Generated from your last 3 reviews
        </span>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2.5" aria-label="Loading trend summary">
          <div className="skeleton-shimmer h-4 w-full" />
          <div className="skeleton-shimmer h-4 w-5/6" />
          <div className="skeleton-shimmer mt-3 h-3.5 w-2/3" />
        </div>
      ) : data?.summary ? (
        <div className="mt-3 space-y-4">
          <p
            className="text-[15px] leading-relaxed"
            style={{ color: "var(--text)" }}
          >
            {data.summary}
          </p>
          {data.actions.length > 0 && (
            <ul
              className="list-disc space-y-1.5 pl-5 text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              {data.actions.map((action, i) => (
                <li key={i}>{action}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm" style={{ color: "var(--text-muted)" }}>
          Trend summary is unavailable right now.
        </p>
      )}
    </section>
  );
}
