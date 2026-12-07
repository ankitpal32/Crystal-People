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
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-500">Loading your review history...</p>
      </section>
    );
  }

  if (reviews.length === 0) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 text-center">
        <h2 className="text-sm font-semibold text-slate-900">
          No reviews yet
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Your monthly check-ins will appear here once a manager submits them.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-900">
        Monthly check-in history ({reviews.length})
      </h2>

      <div className="relative space-y-4 border-l-2 border-slate-200 pl-5">
        {reviews.map((review) => {
          const avg =
            (review.output_quality + review.attendance + review.teamwork) / 3;

          return (
            <article
              key={review.id}
              className="relative rounded-lg border border-slate-200 bg-white p-5"
            >
              <span className="absolute -left-[27px] top-6 h-3 w-3 rounded-full border-2 border-teal-700 bg-white" />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {formatMonthLabel(review.month)}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Reviewed by {review.reviewer_name}
                  </p>
                </div>
                <ScoreBadge label="Average" score={avg} />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <ScoreBadge label="Output" score={review.output_quality} />
                <ScoreBadge label="Attendance" score={review.attendance} />
                <ScoreBadge label="Teamwork" score={review.teamwork} />
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700">
                {review.comment}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
