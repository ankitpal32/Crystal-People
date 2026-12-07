"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";

export default function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const saved = localStorage.getItem("crystal_theme");
    const root = document.documentElement;
    if (saved === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else if (saved === "light") {
      root.classList.add("light");
      root.classList.remove("dark");
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--surface)",
            color: "var(--text)",
            border: "1px solid var(--border-strong)",
            borderRadius: "var(--radius-control)",
            fontSize: "13px",
          },
        }}
      />
    </MotionConfig>
  );
}
