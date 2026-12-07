interface ScoreBadgeProps {
  label?: string;
  score: number;
}

export default function ScoreBadge({ label, score }: ScoreBadgeProps) {
  let colorClass = "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (score <= 2) {
    colorClass = "bg-red-50 text-red-800 border-red-200";
  } else if (score < 4) {
    colorClass = "bg-amber-50 text-amber-800 border-amber-200";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${colorClass}`}
    >
      {label && <span className="text-slate-600">{label}:</span>}
      <span>{Number.isInteger(score) ? score : score.toFixed(1)}/5</span>
    </span>
  );
}
