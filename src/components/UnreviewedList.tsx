export interface EmployeeStatus {
  id: string;
  name: string;
  email: string;
  department: string;
  reviewed: boolean;
}

interface UnreviewedListProps {
  month: string;
  employees: EmployeeStatus[];
  selectedEmployeeId: string;
  loading: boolean;
  onSelectEmployee: (id: string) => void;
}

export default function UnreviewedList({
  month,
  employees,
  selectedEmployeeId,
  loading,
  onSelectEmployee,
}: UnreviewedListProps) {
  const unreviewed = employees.filter((e) => !e.reviewed);
  const reviewed = employees.filter((e) => e.reviewed);

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Team status ({month})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {reviewed.length} of {employees.length} reviewed
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {unreviewed.length} pending
        </span>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Loading team status...</p>
      ) : (
        <div className="mt-4 space-y-5">
          <div>
            <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Unreviewed ({unreviewed.length})
            </h3>
            {unreviewed.length === 0 ? (
              <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                Everyone has been reviewed for {month}.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {unreviewed.map((emp) => {
                  const isSelected = emp.id === selectedEmployeeId;
                  return (
                    <li key={emp.id} className="py-1.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onSelectEmployee(emp.id)}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition ${
                          isSelected
                            ? "bg-teal-50 text-teal-900 ring-1 ring-teal-700"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div>
                          <p className="font-medium text-slate-900">{emp.name}</p>
                          <p className="text-xs text-slate-500">
                            {emp.department}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-teal-700">
                          {isSelected ? "Selected" : "Review"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Reviewed ({reviewed.length})
            </h3>
            {reviewed.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No reviews yet for this month.
              </p>
            ) : (
              <ul className="mt-2 max-h-56 divide-y divide-slate-100 overflow-y-auto pr-1">
                {reviewed.map((emp) => (
                  <li
                    key={emp.id}
                    className="flex items-center justify-between py-1.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-700">{emp.name}</p>
                      <p className="text-slate-400">{emp.department}</p>
                    </div>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                      Done
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
