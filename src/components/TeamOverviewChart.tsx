"use client";

import { memo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface DimensionAverage {
  dimension: string;
  average: number;
}

function TeamOverviewChart({
  data,
  loading,
}: {
  data: DimensionAverage[];
  loading: boolean;
}) {
  return (
    <section className="card-surface p-6">
      <div className="flex items-center justify-between">
        <h2
          className="text-base font-semibold"
          style={{ color: "var(--text)" }}
        >
          Team overview
        </h2>
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
          Average by dimension
        </span>
      </div>

      {loading ? (
        <div className="skeleton-shimmer mt-4 h-40 w-full" />
      ) : data.every((d) => d.average === 0) ? (
        <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>
          Nothing here yet for this month.
        </p>
      ) : (
        <div className="mt-4 h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="dimension"
                tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 5]}
                ticks={[1, 2, 3, 4, 5]}
                tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--surface-subtle)" }}
                contentStyle={{
                  backgroundColor: "var(--surface)",
                  border: "1px solid var(--border-strong)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "var(--text)",
                }}
              />
              <Bar
                dataKey="average"
                name="Average"
                fill="var(--accent)"
                radius={[6, 6, 0, 0]}
                barSize={36}
                animationDuration={300}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default memo(TeamOverviewChart);
