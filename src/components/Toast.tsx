"use client";

import { useEffect } from "react";

export interface ToastMessage {
  id: number;
  type: "success" | "error";
  text: string;
}

export default function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 px-4 py-3 text-sm shadow-sm"
      style={{
        backgroundColor: isError ? "var(--error-bg)" : "var(--success-bg)",
        border: `1px solid ${isError ? "var(--error-border)" : "var(--success-border)"}`,
        color: isError ? "var(--error-text)" : "var(--success-text)",
        borderRadius: "var(--radius-control)",
      }}
    >
      <span className="flex-1">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-xs font-medium opacity-75 hover:opacity-100"
      >
        Close
      </button>
    </div>
  );
}
