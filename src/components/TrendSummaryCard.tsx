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
        // Ignore summary errors so the timeline stays usable.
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
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">
          3-month summary &amp; next steps
        </h2>
        {data && (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
            {data.cached ? "Cached" : data.fallback ? "Basic summary" : "AI summary"}
          </span>
        )}
      </div>

      {loading ? (
        <p className="mt-3 text-sm text-slate-500">
          Summarising your recent check-ins...
        </p>
      ) : data?.summary ? (
        <div className="mt-3 space-y-3 text-sm text-slate-700">
          <p className="leading-relaxed">{data.summary}</p>
          {data.actions.length > 0 && (
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                Suggested focus areas
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
                {data.actions.map((action, i) => (
                  <li key={i}>{action}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500">
          Summary is unavailable right now.
        </p>
      )}
    </section>
  );
}
