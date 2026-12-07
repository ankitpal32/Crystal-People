"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { DEMO_USERS } from "@/lib/users";
import { fadeRise, shakeX } from "@/lib/motion";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [highlightFill, setHighlightFill] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("expired") === "1") {
      setExpiredNotice(true);
    }
  }, []);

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
        setError(
          data.error || "That didn't match. Check your email or password."
        );
        setShakeKey((k) => k + 1);
        return;
      }

      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Network error while signing in. Try again?");
      setShakeKey((k) => k + 1);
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
    setHighlightFill(true);
    setTimeout(() => setHighlightFill(false), 380);
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[1100px] items-center px-4 py-8 sm:px-6 sm:py-10">
      <motion.div
        variants={fadeRise}
        initial="hidden"
        animate="visible"
        className="grid w-full gap-10 md:grid-cols-12 md:items-start"
      >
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

        <div className="space-y-4 md:col-span-7 md:w-full md:max-w-md md:justify-self-end">
          <motion.section
            key={shakeKey}
            variants={shakeX}
            initial="idle"
            animate={shakeKey > 0 ? "shake" : "idle"}
            className="card-surface p-6 transition-all duration-200 sm:p-8"
            style={{
              boxShadow: highlightFill
                ? "0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent)"
                : "var(--shadow-card)",
            }}
          >
            <h1 className="page-title" style={{ color: "var(--text)" }}>
              Sign in
            </h1>

            {expiredNotice && (
              <p
                role="status"
                className="mt-3 px-3 py-2 text-[13px]"
                style={{
                  backgroundColor: "var(--warn-bg)",
                  borderLeft: "3px solid var(--warn-border)",
                  color: "var(--warn-text)",
                  borderRadius: "var(--radius-control)",
                }}
              >
                Your session expired. Please sign in again.
              </p>
            )}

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
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="crystal123"
                    className="control-input w-full pr-14 pl-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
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

              <motion.button
                type="submit"
                disabled={loading}
                whileTap={{ scale: 0.98 }}
                className="btn-primary w-full"
              >
                {loading && (
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
                  />
                )}
                {loading ? "Signing in..." : "Sign in"}
              </motion.button>
            </form>
          </motion.section>

          <section className="card-surface p-5">
            <div className="flex items-center justify-between">
              <h2
                className="text-[13px] font-semibold"
                style={{ color: "var(--text)" }}
              >
                Demo accounts
              </h2>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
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
                  className="py-1 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => fillCredentials(u.email, u.password)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-stone-100/70 dark:hover:bg-stone-800/60"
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
      </motion.div>
    </main>
  );
}
