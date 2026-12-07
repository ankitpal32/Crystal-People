interface ScoreBadgeProps {
  label?: string;
  score: number;
}

export default function ScoreBadge({ label, score }: ScoreBadgeProps) {
  let bg = "var(--score-high-bg)";
  let text = "var(--score-high-text)";

  if (score <= 2.4) {
    bg = "var(--score-low-bg)";
    text = "var(--score-low-text)";
  } else if (score < 3.8) {
    bg = "var(--score-mid-bg)";
    text = "var(--score-mid-text)";
  }

  return (
    <span
      className="tabular-nums inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: bg,
        color: text,
        borderRadius: "var(--radius-pill)",
      }}
    >
      {label && <span className="opacity-80">{label}</span>}
      <span>{Number.isInteger(score) ? score : score.toFixed(1)}</span>
    </span>
  );
}
