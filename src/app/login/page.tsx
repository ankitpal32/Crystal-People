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
  const sampleEmployees = DEMO_USERS.filter((u) => u.role === "employee").slice(
    0,
    4
  );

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

  function fillCredentials(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[1100px] items-center px-4 py-10 sm:px-6">
      <div className="grid w-full gap-10 md:grid-cols-12 md:items-start">
        <div className="md:col-span-5 md:pt-8">
          <p
            className="text-lg font-semibold tracking-tight"
            style={{ color: "var(--text)" }}
          >
            Crystal People
          </p>
          <p
            className="mt-2 text-[15px]"
            style={{ color: "var(--text-muted)" }}
          >
            Monthly check-ins for the team.
          </p>
        </div>

        <div className="space-y-4 md:col-span-7 md:max-w-md md:justify-self-end md:w-full">
          <section className="card-surface p-6 sm:p-8">
            <h1
              className="text-xl font-semibold tracking-tight"
              style={{ color: "var(--text)" }}
            >
              Sign in
            </h1>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-[13px] font-medium"
                  style={{ color: "var(--text-muted)" }}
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
                  className="control-input mt-1.5 w-full px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-[13px] font-medium"
                  style={{ color: "var(--text-muted)" }}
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
                  className="control-input mt-1.5 w-full px-3 text-sm"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="px-3 py-2 text-[13px]"
                  style={{
                    backgroundColor: "var(--error-bg)",
                    border: "1px solid var(--error-border)",
                    color: "var(--error-text)",
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading && (
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
                  />
                )}
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          </section>

          <section className="card-surface p-5">
            <div className="flex items-center justify-between">
              <h2
                className="text-[13px] font-semibold"
                style={{ color: "var(--text)" }}
              >
                Demo accounts
              </h2>
              <span
                className="text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Click a row to fill
              </span>
            </div>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              Password for all demo accounts:{" "}
              <code
                className="px-1.5 py-0.5 text-[11px]"
                style={{
                  backgroundColor: "var(--surface-subtle)",
                  borderRadius: "4px",
                  color: "var(--text)",
                }}
              >
                crystal123
              </code>
            </p>

            <ul
              className="mt-3 divide-y text-xs"
              style={{ borderColor: "var(--border)" }}
            >
              {[...managers, ...sampleEmployees].map((u) => (
                <li
                  key={u.id}
                  style={{ borderColor: "var(--border)" }}
                  className="py-1.5 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => fillCredentials(u.email, u.password)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-stone-100/70"
                  >
                    <div className="min-w-0">
                      <p
                        className="truncate font-medium"
                        style={{ color: "var(--text)" }}
                      >
                        {u.name}
                      </p>
                      <p
                        className="truncate text-[11px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {u.email}
                      </p>
                    </div>
                    <span
                      className="shrink-0 px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor:
                          u.role === "employee"
                            ? "var(--surface-subtle)"
                            : "var(--accent-tint)",
                        color:
                          u.role === "employee"
                            ? "var(--text-muted)"
                            : "var(--accent-tint-text)",
                        borderRadius: "var(--radius-pill)",
                      }}
                    >
                      {u.role}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
