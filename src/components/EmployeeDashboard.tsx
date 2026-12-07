"use client";

import { useEffect, useState } from "react";
import ReviewTimeline, { type ReviewItem } from "./ReviewTimeline";
import TrendSummaryCard from "./TrendSummaryCard";

export default function EmployeeDashboard({
  employeeName,
}: {
  employeeName: string;
}) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadReviews() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/reviews");
        const data = (await res.json()) as {
          reviews?: ReviewItem[];
          error?: string;
        };
        if (!res.ok) {
          if (!cancelled) setError(data.error || "Could not load reviews.");
          return;
        }
        if (!cancelled) {
          setReviews(data.reviews ?? []);
        }
      } catch {
        if (!cancelled) setError("Network error while loading reviews.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadReviews();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Your check-ins, {employeeName}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Monthly scores and feedback from your manager, newest first.
        </p>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <TrendSummaryCard hasReviews={reviews.length > 0} />

      <ReviewTimeline reviews={reviews} loading={loading} />
    </main>
  );
}
