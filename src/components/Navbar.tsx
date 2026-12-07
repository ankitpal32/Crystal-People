"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/auth";

export default function Navbar({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("crystal_theme");
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setIsDark(saved === "dark" || (!saved && systemDark));

    function onScroll() {
      setScrolled(window.scrollY > 4);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    const root = document.documentElement;
    if (next) {
      root.classList.add("dark");
      root.classList.remove("light");
      localStorage.setItem("crystal_theme", "dark");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
      localStorage.setItem("crystal_theme", "light");
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const roleLabel =
    user.role === "admin-manager"
      ? "Admin manager"
      : user.role === "manager"
      ? "Manager"
      : "Employee";

  const isManager = user.role === "admin-manager" || user.role === "manager";

  return (
    <header
      className="sticky top-0 z-40 transition-shadow duration-200"
      style={{
        backgroundColor: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        boxShadow: scrolled ? "0 2px 8px rgba(0, 0, 0, 0.05)" : "none",
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-3 px-4 sm:px-6">
        <span
          className="text-[15px] font-semibold tracking-tight"
          style={{ color: "var(--text)" }}
        >
          Crystal People
        </span>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {isManager && (
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent("crystal:open-palette"))
              }
              title="Open command palette (Ctrl+K / Cmd+K)"
              className="btn-ghost hidden sm:inline-flex text-xs"
              style={{
                border: "1px solid var(--border)",
                height: "30px",
                padding: "0 8px",
              }}
            >
              <span>Quick jump</span>
              <kbd
                className="px-1 text-[10px]"
                style={{
                  backgroundColor: "var(--surface-subtle)",
                  borderRadius: "4px",
                  color: "var(--text-muted)",
                }}
              >
                ⌘K
              </kbd>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
            className="btn-ghost h-8 w-8 justify-center px-0"
          >
            {isDark ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                className="h-4 w-4"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                className="h-4 w-4"
              >
                <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
            )}
          </button>

          <span
            className="hidden text-sm sm:inline"
            style={{ color: "var(--text)" }}
          >
            {user.name}
          </span>
          <span
            className="px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: "var(--surface-subtle)",
              color: "var(--text-muted)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-pill)",
            }}
          >
            {roleLabel}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="btn-ghost"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}
