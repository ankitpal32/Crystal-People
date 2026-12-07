"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-4 py-12">
      <section className="card-surface p-6 sm:p-8">
        <h1
          className="text-lg font-semibold"
          style={{ color: "var(--text)" }}
        >
          Something went wrong
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          {error.message || "We hit an unexpected snag loading this page."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button type="button" onClick={reset} className="btn-primary">
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Go home
          </Link>
        </div>
      </section>
    </main>
  );
}
