"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Avatar from "./Avatar";
import type { EmployeeStatus } from "./UnreviewedList";
import { EASE_OUT } from "@/lib/motion";

interface CommandItem {
  id: string;
  label: string;
  sublabel?: string;
  badge?: string;
  badgeTone?: "accent" | "muted";
  avatarName?: string;
  onSelect: () => void;
}

export default function CommandPalette({
  employees,
  onSelectEmployee,
  onShiftMonth,
  onResetMonth,
  onFocusReviewForm,
}: {
  employees: EmployeeStatus[];
  onSelectEmployee: (id: string) => void;
  onShiftMonth: (delta: number) => void;
  onResetMonth: () => void;
  onFocusReviewForm: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          if (!prev) {
            previousFocusRef.current = document.activeElement as HTMLElement;
          }
          return !prev;
        });
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    function onCustomOpen() {
      previousFocusRef.current = document.activeElement as HTMLElement;
      setOpen(true);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("crystal:open-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("crystal:open-palette", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const baseActions: CommandItem[] = [
      {
        id: "action-new-review",
        label: "Open new review form",
        sublabel: "Jump to score & comment form",
        onSelect: () => onFocusReviewForm(),
      },
      {
        id: "action-prev-month",
        label: "Switch to previous month",
        sublabel: "Month navigation",
        onSelect: () => onShiftMonth(-1),
      },
      {
        id: "action-next-month",
        label: "Switch to next month",
        sublabel: "Month navigation",
        onSelect: () => onShiftMonth(1),
      },
      {
        id: "action-current-month",
        label: "Jump to current month",
        sublabel: "Month navigation",
        onSelect: () => onResetMonth(),
      },
    ];

    const empItems: CommandItem[] = employees.map((emp) => ({
      id: `emp-${emp.id}`,
      label: emp.name,
      sublabel: emp.department,
      avatarName: emp.name,
      badge: emp.reviewed ? "Reviewed" : "Pending",
      badgeTone: emp.reviewed ? "muted" : "accent",
      onSelect: () => {
        onSelectEmployee(emp.id);
        onFocusReviewForm();
      },
    }));

    const all = [...baseActions, ...empItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 10);

    return all
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.sublabel && item.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 10);
  }, [
    employees,
    onFocusReviewForm,
    onResetMonth,
    onSelectEmployee,
    onShiftMonth,
    query,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function handleDialogKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Tab" && dialogRef.current) {
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'input, button, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        items.length ? (i - 1 + items.length) % items.length : 0
      );
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].onSelect();
      setOpen(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-20"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.35)" }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleDialogKeyDown}
            className="flex max-h-[75dvh] w-full max-w-[calc(100vw-2rem)] flex-col overflow-hidden shadow-lg sm:max-w-lg"
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--radius-card)",
            }}
          >
            <div
              className="px-4 py-3"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to an employee, switch month, or open New review..."
                className="w-full bg-transparent text-base focus:outline-none sm:text-sm"
                style={{ color: "var(--text)" }}
              />
            </div>

            <ul className="flex-1 overflow-y-auto p-2">
              {items.length === 0 ? (
                <li
                  className="px-3 py-6 text-center text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  Nothing matches &ldquo;{query}&rdquo;.
                </li>
              ) : (
                items.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          item.onSelect();
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors"
                        style={{
                          backgroundColor: selected
                            ? "var(--surface-subtle)"
                            : "transparent",
                          color: "var(--text)",
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {item.avatarName && <Avatar name={item.avatarName} />}
                          <div className="min-w-0">
                            <p
                              className="truncate font-medium"
                              title={item.label}
                            >
                              {item.label}
                            </p>
                            {item.sublabel && (
                              <p
                                className="truncate text-xs"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {item.sublabel}
                              </p>
                            )}
                          </div>
                        </div>
                        {item.badge && (
                          <span
                            className="shrink-0 px-2 py-0.5 text-[11px] font-medium"
                            style={{
                              borderRadius: "var(--radius-pill)",
                              backgroundColor:
                                item.badgeTone === "accent"
                                  ? "var(--accent-tint)"
                                  : "var(--surface-subtle)",
                              color:
                                item.badgeTone === "accent"
                                  ? "var(--accent-tint-text)"
                                  : "var(--text-muted)",
                            }}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <div
              className="flex items-center justify-between px-4 py-2 text-[11px]"
              style={{
                borderTop: "1px solid var(--border)",
                color: "var(--text-faint)",
              }}
            >
              <span>↑↓ Navigate · ↵ Select</span>
              <span>Esc to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
