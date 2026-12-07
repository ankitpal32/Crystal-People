"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DEMO_USERS } from "@/lib/users";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const managers = DEMO_USERS.filter((u) => u.role !== "employee");
  const sampleEmployees = DEMO_USERS.filter((u) => u.role === "employee").slice(0, 6);

  async function submitLogin(loginEmail: string, loginPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };

      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }

      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitLogin(email, password);
  }

  function fillAndSignIn(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    void submitLogin(demoEmail, demoPassword);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="grid gap-8 md:grid-cols-2 md:items-start">
        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-slate-900">
              Crystal People (Lite)
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monthly performance check-ins for Crystal Group.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700"
              >
                Work email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="meera.nair@crystalgroup.in"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="crystal123"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">
            Demo accounts
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Click any account to sign in immediately. Password for all accounts:{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              crystal123
            </code>
          </p>

          <div className="mt-4">
            <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Managers
            </h3>
            <ul className="mt-2 space-y-1.5">
              {managers.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => fillAndSignIn(u.email, u.password)}
                    disabled={loading}
                    className="flex w-full items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-left text-xs hover:border-teal-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <div>
                      <span className="font-medium text-slate-900">
                        {u.name}
                      </span>
                      <span className="ml-2 text-slate-500">{u.email}</span>
                    </div>
                    <span className="rounded bg-teal-50 px-2 py-0.5 font-medium text-teal-800">
                      {u.role}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5">
            <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Sample Employees (20 total in config)
            </h3>
            <ul className="mt-2 space-y-1.5">
              {sampleEmployees.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => fillAndSignIn(u.email, u.password)}
                    disabled={loading}
                    className="flex w-full items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-left text-xs hover:border-teal-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <div>
                      <span className="font-medium text-slate-900">
                        {u.name}
                      </span>
                      <span className="ml-2 text-slate-500">
                        {u.department}
                      </span>
                    </div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      employee
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </main>
  );
}
