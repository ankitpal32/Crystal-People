"use client";

import { memo, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReviewItem } from "./ReviewTimeline";

function formatShortMonth(monthDate: string): string {
  const [year, month] = monthDate.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthDate;
  return date.toLocaleDateString("en-IN", { month: "short" });
}

function EmployeeTrendChart({ reviews }: { reviews: ReviewItem[] }) {
  const [range, setRange] = useState<3 | 6>(3);
  const [visible, setVisible] = useState({
    output: true,
    attendance: true,
    teamwork: true,
  });

  const chartData = useMemo(() => {
    return reviews
      .slice(0, range)
      .reverse()
      .map((r) => ({
        month: formatShortMonth(r.month),
        output: r.output_quality,
        attendance: r.attendance,
        teamwork: r.teamwork,
      }));
  }, [reviews, range]);

  if (reviews.length < 2) return null;

  return (
    <section className="card-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="text-base font-semibold"
          style={{ color: "var(--text)" }}
        >
          Dimensions over time
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {(
              [
                { key: "output", label: "Output", color: "var(--accent)" },
                { key: "attendance", label: "Attendance", color: "var(--accent-secondary)" },
                { key: "teamwork", label: "Teamwork", color: "var(--text-muted)" },
              ] as const
            ).map((dim) => {
              const active = visible[dim.key];
              return (
                <button
                  key={dim.key}
                  type="button"
                  onClick={() =>
                    setVisible((v) => ({ ...v, [dim.key]: !v[dim.key] }))
                  }
                  className="px-2.5 py-1 text-xs font-medium transition-opacity"
                  style={{
                    borderRadius: "var(--radius-pill)",
                    border: "1px solid var(--border)",
                    backgroundColor: active
                      ? "var(--surface-subtle)"
                      : "transparent",
                    color: active ? "var(--text)" : "var(--text-faint)",
                    opacity: active ? 1 : 0.65,
                  }}
                >
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: dim.color }}
                  />
                  {dim.label}
                </button>
              );
            })}
          </div>

          <div
            className="flex overflow-hidden text-xs"
            style={{
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {([3, 6] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setRange(m)}
                className="px-2.5 py-1 font-medium transition-colors"
                style={{
                  backgroundColor:
                    range === m ? "var(--surface-subtle)" : "transparent",
                  color: range === m ? "var(--text)" : "var(--text-muted)",
                }}
              >
                {m}M
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 12, left: -24, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border)"
            />
            <XAxis
              dataKey="month"
              tick={{ fill: "var(--text-muted)", fontSize: 12 }}
              axisLine={{ stroke: "var(--border)" }}
              tickLine={false}
            />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              tick={{ fill: "var(--text-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border-strong)",
                borderRadius: "8px",
                fontSize: "12px",
                color: "var(--text)",
              }}
            />
            {visible.output && (
              <Line
                type="monotone"
                dataKey="output"
                name="Output"
                stroke="var(--accent)"
                strokeWidth={2}
                dot={{ r: 3 }}
                animationDuration={280}
              />
            )}
            {visible.attendance && (
              <Line
                type="monotone"
                dataKey="attendance"
                name="Attendance"
                stroke="var(--accent-secondary)"
                strokeWidth={2}
                dot={{ r: 3 }}
                animationDuration={280}
              />
            )}
            {visible.teamwork && (
              <Line
                type="monotone"
                dataKey="teamwork"
                name="Teamwork"
                stroke="var(--text-muted)"
                strokeWidth={2}
                dot={{ r: 3 }}
                animationDuration={280}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default memo(EmployeeTrendChart);
