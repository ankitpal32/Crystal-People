"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { DEMO_USERS } from "@/lib/users";
import { fadeRise, shakeX } from "@/lib/motion";

export default function LoginPage() {
  const router = useRouter();
  const [roleTab, setRoleTab] = useState<"manager" | "employee">("manager");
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
  const employees = DEMO_USERS.filter((u) => u.role === "employee").slice(0, 5);
  const visibleDemoUsers = roleTab === "manager" ? managers : employees;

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
    <main className="mx-auto flex min-h-[100dvh] max-w-[1160px] items-center px-4 py-8 sm:px-6">
      <motion.div
        variants={fadeRise}
        initial="hidden"
        animate="visible"
        className="grid w-full gap-8 lg:grid-cols-12 lg:items-stretch"
      >
        {/* Left split-screen brand panel */}
        <section
          className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-5"
          style={{
            backgroundColor: "var(--surface-subtle)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-card)",
          }}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "#ffffff",
                }}
              >
                <Layers className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p
                  className="text-base font-semibold tracking-tight"
                  style={{ color: "var(--text)" }}
                >
                  Crystal People
                </p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Crystal Group · Internal HR
                </p>
              </div>
            </div>

            <h1
              className="mt-8 text-2xl font-semibold tracking-tight"
              style={{ color: "var(--text)" }}
            >
              Monthly check-ins made clear and consistent.
            </h1>
            <p
              className="mt-3 text-sm leading-relaxed"
              style={{ color: "var(--text-muted)" }}
            >
              Score Output Quality, Attendance, and Teamwork each month, catch
              mismatches before publishing, and share clear growth summaries.
            </p>
          </div>

          <ul className="mt-8 space-y-3 text-xs" style={{ color: "var(--text-muted)" }}>
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--accent)" }}
                aria-hidden="true"
              />
              <span>20-person team tracking with pending reminders</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--accent)" }}
                aria-hidden="true"
              />
              <span>AI consistency check &amp; specific feedback helper</span>
            </li>
            <li className="flex items-center gap-2.5">
              <TrendingUp
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--accent)" }}
                aria-hidden="true"
              />
              <span>Private employee timeline with 3-month trend summaries</span>
            </li>
          </ul>
        </section>

        {/* Right login + role selection */}
        <div className="flex flex-col justify-center space-y-4 lg:col-span-7 lg:pl-4">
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  className="text-xl font-semibold tracking-tight"
                  style={{ color: "var(--text)" }}
                >
                  Sign in to your workspace
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                  Choose a role below to fill a demo account or enter your credentials.
                </p>
              </div>
            </div>

            {/* Role selection */}
            <div
              role="tablist"
              aria-label="Select role"
              className="mt-5 grid grid-cols-2 gap-2 p-1"
              style={{
                backgroundColor: "var(--surface-subtle)",
                borderRadius: "var(--radius-control)",
                border: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={roleTab === "manager"}
                onClick={() => setRoleTab("manager")}
                className="flex h-9 items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors"
                style={{
                  backgroundColor:
                    roleTab === "manager" ? "var(--surface)" : "transparent",
                  color:
                    roleTab === "manager" ? "var(--accent)" : "var(--text-muted)",
                  boxShadow:
                    roleTab === "manager" ? "var(--shadow-card)" : "none",
                }}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Manager
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={roleTab === "employee"}
                onClick={() => setRoleTab("employee")}
                className="flex h-9 items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors"
                style={{
                  backgroundColor:
                    roleTab === "employee" ? "var(--surface)" : "transparent",
                  color:
                    roleTab === "employee"
                      ? "var(--accent)"
                      : "var(--text-muted)",
                  boxShadow:
                    roleTab === "employee" ? "var(--shadow-card)" : "none",
                }}
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Employee
              </button>
            </div>

            {expiredNotice && (
              <p
                role="status"
                className="mt-4 px-3 py-2 text-[13px]"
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
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                    style={{ color: "var(--text-faint)" }}
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="meera.nair@crystalgroup.in"
                    className="control-input w-full pr-3 pl-9 text-sm"
                  />
                </div>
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
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                    style={{ color: "var(--text-faint)" }}
                    aria-hidden="true"
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="crystal123"
                    className="control-input w-full pr-12 pl-9 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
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
              <h3
                className="text-[13px] font-semibold"
                style={{ color: "var(--text)" }}
              >
                Demo {roleTab === "manager" ? "manager" : "employee"} accounts
              </h3>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                Password:{" "}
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
              </span>
            </div>

            <ul
              className="mt-3 divide-y text-xs"
              style={{ borderColor: "var(--border)" }}
            >
              {visibleDemoUsers.map((u) => (
                <li
                  key={u.id}
                  style={{ borderColor: "var(--border)" }}
                  className="py-1 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => fillCredentials(u.email, u.password)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-violet-50/60 dark:hover:bg-violet-950/30"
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
                        backgroundColor: "var(--accent-tint)",
                        color: "var(--accent-tint-text)",
                        borderRadius: "var(--radius-pill)",
                      }}
                    >
                      Use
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
