"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Avatar from "./Avatar";
import type { EmployeeStatus } from "./UnreviewedList";
import { EASE_OUT } from "@/lib/motion";

export default function EmployeeCombobox({
  employees,
  selectedId,
  onSelect,
}: {
  employees: EmployeeStatus[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = employees.find((e) => e.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [employees, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      onSelect(filtered[activeIndex].id);
      setQuery("");
      setOpen(false);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor="employee-combobox"
        className="block text-[13px] font-medium"
        style={{ color: "var(--text-muted)" }}
      >
        Employee
      </label>

      <div className="relative mt-1.5">
        <input
          id="employee-combobox"
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="employee-listbox"
          aria-autocomplete="list"
          value={open ? query : selected ? `${selected.name} (${selected.department})` : ""}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search employee by name or department..."
          className="control-input w-full pr-16 pl-3 text-sm"
        />
        {selected && !open && (
          <span
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 px-2 py-0.5 text-[11px] font-medium"
            style={{
              borderRadius: "var(--radius-pill)",
              backgroundColor: selected.reviewed
                ? "var(--score-high-bg)"
                : "var(--surface-subtle)",
              color: selected.reviewed
                ? "var(--score-high-text)"
                : "var(--text-muted)",
            }}
          >
            {selected.reviewed ? "Reviewed" : "Pending"}
          </span>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.ul
            id="employee-listbox"
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: EASE_OUT }}
            className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto p-1.5 shadow-lg"
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {filtered.length === 0 ? (
              <li
                className="px-3 py-4 text-center text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                No matching employees.
              </li>
            ) : (
              filtered.map((emp, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={emp.id} role="option" aria-selected={emp.id === selectedId}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelect(emp.id);
                        setQuery("");
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
                      style={{
                        backgroundColor: isActive
                          ? "var(--surface-subtle)"
                          : "transparent",
                        color: "var(--text)",
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={emp.name} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{emp.name}</p>
                          <p
                            className="truncate text-xs"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {emp.department}
                          </p>
                        </div>
                      </div>
                      <span
                        className="shrink-0 px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          borderRadius: "var(--radius-pill)",
                          backgroundColor: emp.reviewed
                            ? "var(--score-high-bg)"
                            : "var(--surface-subtle)",
                          color: emp.reviewed
                            ? "var(--score-high-text)"
                            : "var(--text-muted)",
                        }}
                      >
                        {emp.reviewed ? "Reviewed" : "Pending"}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
