"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Command, Layers, LogOut, Moon, Sun } from "lucide-react";
import Avatar from "./Avatar";
import type { SessionUser } from "@/lib/auth";

export default function Navbar({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("crystal_theme");
    const systemDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    setIsDark(saved === "dark" || (!saved && systemDark));

    function onScroll() {
      setScrolled(window.scrollY > 4);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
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
        boxShadow: scrolled ? "0 2px 10px rgba(22, 27, 51, 0.06)" : "none",
      }}
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{
              backgroundColor: "var(--accent-tint)",
              color: "var(--accent)",
            }}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
          </span>
          <span
            className="text-[15px] font-semibold tracking-tight"
            style={{ color: "var(--text)" }}
          >
            Crystal People
          </span>
          <span
            className="hidden rounded-full px-2 py-0.5 text-[11px] font-medium sm:inline-block"
            style={{
              backgroundColor: "var(--surface-subtle)",
              color: "var(--text-muted)",
            }}
          >
            Lite
          </span>
        </div>

        {/* Desktop controls */}
        <div className="hidden items-center gap-2.5 sm:flex">
          {isManager && (
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent("crystal:open-palette"))
              }
              title="Open command palette (Ctrl+K / Cmd+K)"
              className="btn-ghost text-xs"
              style={{
                border: "1px solid var(--border)",
                height: "32px",
                padding: "0 10px",
              }}
            >
              <Command className="h-3.5 w-3.5" aria-hidden="true" />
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
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <div
            className="flex items-center gap-2 pl-2"
            style={{ borderLeft: "1px solid var(--border)" }}
          >
            <Avatar name={user.name} />
            <span
              className="max-w-[150px] truncate text-sm font-medium"
              title={user.name}
              style={{ color: "var(--text)" }}
            >
              {user.name}
            </span>
            <span
              className="px-2.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--accent-tint)",
                color: "var(--accent-tint-text)",
                borderRadius: "var(--radius-pill)",
              }}
            >
              {roleLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="btn-ghost"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>

        {/* Mobile compact user menu */}
        <div ref={menuRef} className="relative flex items-center gap-1.5 sm:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Open account menu"
            className="flex h-11 items-center gap-2 rounded-lg px-1.5"
          >
            <Avatar name={user.name} size="md" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute top-full right-0 z-50 mt-1.5 w-60 p-2 shadow-lg"
              style={{
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border-strong)",
                borderRadius: "var(--radius-card)",
              }}
            >
              <div
                className="px-2.5 py-2"
                style={{ borderBottom: "1px solid var(--border)" }}
              >
                <p
                  className="truncate text-sm font-medium"
                  title={user.name}
                  style={{ color: "var(--text)" }}
                >
                  {user.name}
                </p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {roleLabel}
                </p>
              </div>

              <div className="mt-1 space-y-0.5">
                {isManager && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      window.dispatchEvent(
                        new CustomEvent("crystal:open-palette")
                      );
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm"
                    style={{ color: "var(--text)" }}
                  >
                    <span className="flex items-center gap-2">
                      <Command className="h-3.5 w-3.5" aria-hidden="true" />
                      Quick jump
                    </span>
                    <span className="text-xs" style={{ color: "var(--text-faint)" }}>
                      ⌘K
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={toggleTheme}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm"
                  style={{ color: "var(--text)" }}
                >
                  {isDark ? (
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isDark ? "Light mode" : "Dark mode"}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm"
                  style={{ color: "var(--error-text)" }}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
