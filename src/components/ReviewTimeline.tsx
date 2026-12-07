import ScoreBadge from "./ScoreBadge";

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

function formatMonthLabel(monthDate: string): string {
  const [year, month] = monthDate.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthDate;
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export default function ReviewTimeline({
  reviews,
  loading,
}: {
  reviews: ReviewItem[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <section className="space-y-4" aria-label="Loading check-in timeline">
        {[1, 2].map((i) => (
          <div key={i} className="card-surface p-6 space-y-3">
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
      <section className="card-surface flex items-center gap-3 p-6">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="h-5 w-5 shrink-0"
          style={{ color: "var(--text-faint)" }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No reviews yet. Monthly check-ins will appear here once submitted.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <h2
        className="text-base font-semibold"
        style={{ color: "var(--text)" }}
      >
        History
      </h2>

      <div
        className="relative space-y-5 pl-6"
        style={{ borderLeft: "1px solid var(--border-strong)" }}
      >
        {reviews.map((review) => {
          const avg =
            (review.output_quality + review.attendance + review.teamwork) / 3;

          return (
            <article key={review.id} className="card-surface relative p-6">
              <span
                aria-hidden="true"
                className="absolute -left-[29px] top-7 h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: "var(--surface)",
                  border: "2px solid var(--accent)",
                }}
              />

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
                    {review.reviewer_name}
                  </p>
                </div>
                <ScoreBadge label="Avg" score={avg} />
              </div>

              <div className="mt-3.5 flex flex-wrap gap-2">
                <ScoreBadge label="Output" score={review.output_quality} />
                <ScoreBadge label="Attendance" score={review.attendance} />
                <ScoreBadge label="Teamwork" score={review.teamwork} />
              </div>

              <p
                className="mt-4 text-[15px] leading-relaxed"
                style={{ color: "var(--text)" }}
              >
                {review.comment}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
