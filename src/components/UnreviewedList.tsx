"use client";

import { AnimatePresence, motion } from "framer-motion";
import Avatar from "./Avatar";
import { EASE_OUT } from "@/lib/motion";

export interface EmployeeStatus {
  id: string;
  name: string;
  email: string;
  department: string;
  reviewed: boolean;
  review?: {
    id: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
    comment?: string;
    created_at?: string;
    ai_flag?: { consistent?: boolean; issue?: string } | null;
  } | null;
}

interface UnreviewedListProps {
  monthLabel: string;
  employees: EmployeeStatus[];
  selectedEmployeeId: string;
  loading: boolean;
  onSelectEmployee: (id: string) => void;
}

export default function UnreviewedList({
  monthLabel,
  employees,
  selectedEmployeeId,
  loading,
  onSelectEmployee,
}: UnreviewedListProps) {
  const unreviewed = employees.filter((e) => !e.reviewed);
  const reviewed = employees.filter((e) => e.reviewed);

  return (
    <section className="card-surface p-6">
      <div className="flex items-center justify-between gap-2">
        <h2
          className="text-base font-semibold"
          style={{ color: "var(--text)" }}
        >
          Pending this month
        </h2>
        <span
          className="tabular-nums px-2.5 py-0.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--surface-subtle)",
            color: "var(--text-muted)",
            borderRadius: "var(--radius-pill)",
          }}
        >
          {unreviewed.length}
        </span>
      </div>
      <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
        {monthLabel}
      </p>

      {loading ? (
        <div className="mt-4 space-y-3" aria-label="Loading pending list">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="skeleton-shimmer h-7 w-7 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton-shimmer h-3.5 w-2/3" />
                <div className="skeleton-shimmer h-2.5 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {unreviewed.length === 0 ? (
            <p
              className="px-3 py-3 text-[13px]"
              style={{
                backgroundColor: "var(--surface-subtle)",
                color: "var(--text-muted)",
                borderRadius: "var(--radius-control)",
              }}
            >
              Everyone has been reviewed for {monthLabel}.
            </p>
          ) : (
            <ul
              className="divide-y"
              style={{ borderColor: "var(--border)" }}
            >
              <AnimatePresence initial={false}>
                {unreviewed.map((emp) => {
                  const isSelected = emp.id === selectedEmployeeId;
                  return (
                    <motion.li
                      key={emp.id}
                      layout
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.18, ease: EASE_OUT }}
                      style={{ borderColor: "var(--border)" }}
                      className="group flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={emp.name} />
                        <div className="min-w-0">
                          <p
                            className="truncate text-sm font-medium"
                            title={emp.name}
                            style={{ color: "var(--text)" }}
                          >
                            {emp.name}
                          </p>
                          <p
                            className="truncate text-xs"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {emp.department}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectEmployee(emp.id)}
                        className={`shrink-0 text-xs font-medium transition-opacity ${
                          isSelected
                            ? "opacity-100"
                            : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                        }`}
                        style={{
                          color: isSelected
                            ? "var(--text-muted)"
                            : "var(--accent)",
                        }}
                      >
                        {isSelected ? "Selected" : "Review"}
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}

          {reviewed.length > 0 && (
            <details
              className="pt-3"
              style={{ borderTop: "1px solid var(--border)" }}
            >
              <summary
                className="cursor-pointer select-none text-xs font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                Reviewed ({reviewed.length})
              </summary>
              <ul className="mt-2.5 max-h-52 space-y-2 overflow-y-auto pr-1">
                {reviewed.map((emp) => (
                  <li
                    key={emp.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar name={emp.name} />
                      <span
                        className="truncate"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {emp.name}
                      </span>
                    </div>
                    <span
                      className="shrink-0 text-[11px]"
                      style={{ color: "var(--text-faint)" }}
                    >
                      {emp.department}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  );
}
