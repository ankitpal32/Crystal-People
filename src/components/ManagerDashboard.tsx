"use client";

import { useCallback, useEffect, useState } from "react";
import ReviewForm from "./ReviewForm";
import UnreviewedList, { type EmployeeStatus } from "./UnreviewedList";
import HrQuestionBox from "./HrQuestionBox";

function getCurrentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export default function ManagerDashboard() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [employees, setEmployees] = useState<EmployeeStatus[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchEmployees = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(
        `/api/employees?month=${encodeURIComponent(targetMonth)}`
      );
      const data = (await res.json()) as {
        employees?: EmployeeStatus[];
        error?: string;
      };
      if (!res.ok) {
        setLoadError(data.error || "Failed to load team status.");
        return;
      }
      const list = data.employees ?? [];
      setEmployees(list);

      setSelectedEmployeeId((prev) => {
        if (prev && list.some((e) => e.id === prev)) return prev;
        const firstUnreviewed = list.find((e) => !e.reviewed);
        return firstUnreviewed?.id ?? list[0]?.id ?? "";
      });
    } catch {
      setLoadError("Network error while loading employees.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEmployees(month);
  }, [month, fetchEmployees]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {loadError && (
        <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ReviewForm
            month={month}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            onMonthChange={setMonth}
            onEmployeeChange={setSelectedEmployeeId}
            onReviewSubmitted={() => void fetchEmployees(month)}
          />
          <HrQuestionBox />
        </div>

        <div>
          <UnreviewedList
            month={month}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            loading={loading}
            onSelectEmployee={setSelectedEmployeeId}
          />
        </div>
      </div>
    </main>
  );
}
