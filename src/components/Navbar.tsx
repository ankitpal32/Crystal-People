"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionUser } from "@/lib/auth";

export default function Navbar({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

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

  return (
    <header
      style={{
        backgroundColor: "var(--surface)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-3 px-4 sm:px-6">
        <span
          className="text-[15px] font-semibold tracking-tight"
          style={{ color: "var(--text)" }}
        >
          Crystal People
        </span>

        <div className="flex items-center gap-2.5 sm:gap-3">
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
