"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Send, Wand2 } from "lucide-react";
import EmployeeCombobox from "./EmployeeCombobox";
import ScoreBadge from "./ScoreBadge";
import ConfirmDialog from "./ConfirmDialog";
import type { EmployeeStatus } from "./UnreviewedList";
import { slideDown } from "@/lib/motion";

interface ConsistencyWarning {
  consistent: boolean;
  severity: "none" | "low" | "high";
  issue: string;
  suggestion: string;
}

interface RewriteSuggestion {
  needs_improvement: boolean;
  reason: string;
  rewrite: string;
}

interface ReviewFormProps {
  month: string;
  employees: EmployeeStatus[];
  selectedEmployeeId: string;
  formFocusTrigger: number;
  onEmployeeChange: (id: string) => void;
  onReviewSubmitted: (reviewId: string, employeeName: string) => void;
  onErrorToast: (message: string) => void;
}

const SCORE_TOOLTIPS: Record<string, Record<number, string>> = {
  output: {
    1: "Needs frequent rework",
    2: "Inconsistent quality",
    3: "Meets expectations",
    4: "Reliable, clean output",
    5: "Sets the quality bar",
  },
  attendance: {
    1: "Frequent unscheduled absences",
    2: "Occasional lateness or misses",
    3: "Generally on time",
    4: "Dependable availability",
    5: "Always punctual and present",
  },
  teamwork: {
    1: "Struggles to collaborate",
    2: "Needs prompting to share",
    3: "Works fine with others",
    4: "Helpful and proactive",
    5: "Lifts the whole team",
  },
};

function getScoreColors(score: number) {
  if (score <= 2) {
    return { bg: "var(--score-low-bg)", text: "var(--score-low-text)" };
  }
  if (score === 3) {
    return { bg: "var(--score-mid-bg)", text: "var(--score-mid-text)" };
  }
  return { bg: "var(--score-high-bg)", text: "var(--score-high-text)" };
}

function getCommentQuality(text: string): { label: string; color: string } {
  const len = text.trim().length;
  if (len < 15) return { label: "Too short", color: "var(--score-low-text)" };
  if (len < 45)
    return { label: "Getting specific", color: "var(--score-mid-text)" };
  return { label: "Specific", color: "var(--score-high-text)" };
}

function ScoreRow({
  id,
  dimensionKey,
  label,
  hint,
  value,
  onChange,
}: {
  id: string;
  dimensionKey: "output" | "attendance" | "teamwork";
  label: string;
  hint: string;
  value: number;
  onChange: (val: number) => void;
}) {
  const [hoveredScore, setHoveredScore] = useState<number | null>(null);
  const tooltips = SCORE_TOOLTIPS[dimensionKey];

  function handleKeyDown(e: React.KeyboardEvent, score: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, score + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(1, score - 1));
    }
  }

  return (
    <div className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <label
          id={`${id}-label`}
          className="block text-sm font-medium"
          style={{ color: "var(--text)" }}
        >
          {label}
        </label>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          {hint}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        className="flex flex-wrap items-center gap-1.5"
      >
        {[1, 2, 3, 4, 5].map((score) => {
          const active = value === score;
          const colors = getScoreColors(score);
          const showTooltip = hoveredScore === score;

          return (
            <div key={score} className="relative">
              <button
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                onClick={() => onChange(score)}
                onKeyDown={(e) => handleKeyDown(e, score)}
                onMouseEnter={() => setHoveredScore(score)}
                onMouseLeave={() => setHoveredScore(null)}
                className="tabular-nums relative flex h-11 w-11 items-center justify-center text-sm font-medium transition-colors focus-visible:outline-none"
                style={{
                  borderRadius: "var(--radius-control)",
                  color: active ? colors.text : "var(--text)",
                  border: active
                    ? "1px solid transparent"
                    : "1px solid var(--border-strong)",
                  backgroundColor: "var(--surface)",
                }}
              >
                {active && (
                  <motion.span
                    layoutId={`score-pill-${id}`}
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    className="absolute inset-0"
                    style={{
                      backgroundColor: colors.bg,
                      borderRadius: "var(--radius-control)",
                    }}
                  />
                )}
                <span className="relative z-10">{score}</span>
              </button>

              {showTooltip && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap px-2 py-1 text-[11px] shadow-sm"
                  style={{
                    backgroundColor: "var(--text)",
                    color: "var(--surface)",
                    borderRadius: "6px",
                  }}
                >
                  {score} = {tooltips[score]}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ReviewForm({
  month,
  employees,
  selectedEmployeeId,
  formFocusTrigger,
  onEmployeeChange,
  onReviewSubmitted,
  onErrorToast,
}: ReviewFormProps) {
  const prefersReduced = useReducedMotion();
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const [outputQuality, setOutputQuality] = useState(4);
  const [attendance, setAttendance] = useState(4);
  const [teamwork, setTeamwork] = useState(4);
  const [comment, setComment] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [savedCheck, setSavedCheck] = useState(false);

  const [checkingConsistency, setCheckingConsistency] = useState(false);
  const [consistencyResult, setConsistencyResult] =
    useState<ConsistencyWarning | null>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const [rewriting, setRewriting] = useState(false);
  const [rewriteSuggestion, setRewriteSuggestion] =
    useState<RewriteSuggestion | null>(null);
  const [employeeError, setEmployeeError] = useState<string | null>(null);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);
  const liveAverage = (outputQuality + attendance + teamwork) / 3;
  const quality = getCommentQuality(comment);

  useEffect(() => {
    if (formFocusTrigger > 0) {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => commentRef.current?.focus(), 250);
    }
  }, [formFocusTrigger]);

  // Debounced automatic consistency check once comment is meaningful.
  useEffect(() => {
    const trimmed = comment.trim();
    if (trimmed.length < 12) {
      setConsistencyResult(null);
      setConfirmDialogOpen(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCheckingConsistency(true);
      setConfirmDialogOpen(false);
      try {
        const res = await fetch("/api/ai/consistency", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            output_quality: outputQuality,
            attendance,
            teamwork,
            comment: trimmed,
          }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as ConsistencyWarning & {
          fallback?: boolean;
          fallbackReason?: string;
        };
        if (!cancelled) {
          if (json.fallback && json.fallbackReason) {
            setInlineError(json.fallbackReason);
            setConsistencyResult(null);
          } else {
            setConsistencyResult(json);
          }
        }
      } catch {
        // Silent fallback if AI is unavailable.
      } finally {
        if (!cancelled) setCheckingConsistency(false);
      }
    }, 1200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [outputQuality, attendance, teamwork, comment]);

  async function saveReview(aiFlag: ConsistencyWarning | null) {
    setInlineError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: selectedEmployeeId,
          month,
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment: comment.trim(),
          ai_flag: aiFlag,
        }),
      });

      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        return;
      }
      const data = (await res.json()) as {
        review?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.review) {
        const msg = data.error || "That didn't save. Try again?";
        setInlineError(msg);
        onErrorToast(msg);
        return;
      }

      setSavedCheck(true);
      setTimeout(() => setSavedCheck(false), 600);
      setComment("");
      setConsistencyResult(null);
      setConfirmDialogOpen(false);
      setRewriteSuggestion(null);
      onReviewSubmitted(
        data.review.id,
        selectedEmployee?.name ?? "employee"
      );
    } catch {
      const msg = "That didn't save. Try again?";
      setInlineError(msg);
      onErrorToast(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInlineError(null);
    setEmployeeError(null);
    setCommentError(null);

    const trimmed = comment.trim();
    if (!selectedEmployeeId) {
      setEmployeeError("Please choose an employee.");
      document.getElementById("employee-combobox")?.focus();
      return;
    }
    if (trimmed.length < 3) {
      setCommentError("Please add a brief comment (at least 3 characters).");
      commentRef.current?.focus();
      return;
    }

    if (consistencyResult && !consistencyResult.consistent) {
      setConfirmDialogOpen(true);
      return;
    }

    await saveReview(null);
  }

  async function handleSuggestRewrite() {
    setInlineError(null);
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setInlineError("Write a short draft comment first.");
      return;
    }

    setRewriting(true);
    setRewriteSuggestion(null);
    try {
      const res = await fetch("/api/ai/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment: trimmed,
        }),
      });
      const data = (await res.json()) as RewriteSuggestion & { error?: string };
      if (!res.ok) {
        setInlineError(data.error || "Could not generate suggestion.");
        return;
      }
      setRewriteSuggestion(data);
    } catch {
      setInlineError("Feedback helper is unavailable right now.");
    } finally {
      setRewriting(false);
    }
  }

  function applySuggestionWithTypewriter(text: string) {
    setRewriteSuggestion(null);
    if (prefersReduced) {
      setComment(text);
      return;
    }
    let idx = 0;
    setComment("");
    const step = Math.max(1, Math.ceil(text.length / 22));
    const timer = setInterval(() => {
      idx += step;
      setComment(text.slice(0, idx));
      if (idx >= text.length) {
        clearInterval(timer);
      }
    }, 14);
  }

  const showWarning = Boolean(
    consistencyResult && !consistencyResult.consistent
  );

  return (
    <section ref={sectionRef} className="card-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          className="text-base font-semibold"
          style={{ color: "var(--text)" }}
        >
          New review
        </h2>
        <ScoreBadge label="Average:" score={liveAverage} />
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-6">
        <EmployeeCombobox
          employees={employees}
          selectedId={selectedEmployeeId}
          onSelect={(id) => {
            setInlineError(null);
            setEmployeeError(null);
            onEmployeeChange(id);
          }}
        />
        {employeeError && (
          <p
            role="alert"
            className="-mt-4 text-xs"
            style={{ color: "var(--error-text)" }}
          >
            {employeeError}
          </p>
        )}

        {selectedEmployee?.reviewed && (
          <p
            className="px-3.5 py-2.5 text-[13px]"
            style={{
              backgroundColor: "var(--warn-bg)",
              borderLeft: "3px solid var(--warn-border)",
              color: "var(--warn-text)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {selectedEmployee.name} already has a review for {month}.
          </p>
        )}

        <div
          className="divide-y"
          style={{
            borderTop: "1px solid var(--border)",
            borderBottom: "1px solid var(--border)",
            borderColor: "var(--border)",
          }}
        >
          <p className="py-2 text-xs" style={{ color: "var(--text-muted)" }}>
            Scale: 1 = Needs attention · 3 = Meets expectations · 5 = Exceptional
          </p>
          <ScoreRow
            id="output-quality"
            dimensionKey="output"
            label="Output quality"
            hint="Quality and accuracy of work"
            value={outputQuality}
            onChange={setOutputQuality}
          />
          <ScoreRow
            id="attendance"
            dimensionKey="attendance"
            label="Attendance"
            hint="Punctuality and availability"
            value={attendance}
            onChange={setAttendance}
          />
          <ScoreRow
            id="teamwork"
            dimensionKey="teamwork"
            label="Teamwork"
            hint="Collaboration and communication"
            value={teamwork}
            onChange={setTeamwork}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label
                htmlFor="comment"
                className="block text-[13px] font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                Comment
              </label>
              {checkingConsistency ? (
                <span
                  className="skeleton-shimmer px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    color: "var(--text-muted)",
                    borderRadius: "var(--radius-pill)",
                  }}
                >
                  Checking...
                </span>
              ) : (
                consistencyResult?.consistent && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: "var(--score-high-bg)",
                      color: "var(--score-high-text)",
                      borderRadius: "var(--radius-pill)",
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Looks consistent
                  </span>
                )
              )}
            </div>

            <button
              type="button"
              onClick={handleSuggestRewrite}
              disabled={rewriting || comment.trim().length < 3}
              className="btn-ghost text-xs"
              style={{ color: "var(--accent)" }}
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              {rewriting ? "Drafting..." : "Help me make this more specific"}
            </button>
          </div>

          <textarea
            id="comment"
            ref={commentRef}
            rows={4}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (e.target.value.trim().length >= 3) setCommentError(null);
            }}
            placeholder="Share concrete observations from this month..."
            className="mt-1.5 w-full p-3 text-base transition-colors focus:outline-none sm:text-sm"
            style={{
              backgroundColor: "var(--surface)",
              border: `1px solid ${commentError ? "var(--error-border)" : "var(--border-strong)"}`,
              borderRadius: "var(--radius-control)",
              color: "var(--text)",
            }}
          />
          {commentError && (
            <p
              role="alert"
              className="mt-1 text-xs"
              style={{ color: "var(--error-text)" }}
            >
              {commentError}
            </p>
          )}

          <div className="mt-1 flex items-center justify-between text-xs">
            <span style={{ color: quality.color }}>{quality.label}</span>
            <span className="tabular-nums" style={{ color: "var(--text-faint)" }}>
              {comment.trim().length} / 2000
            </span>
          </div>

          <AnimatePresence>
            {rewriteSuggestion && (
              <motion.div
                variants={slideDown}
                initial="hidden"
                animate="visible"
                exit="exit"
                aria-live="polite"
                className="mt-2.5 overflow-hidden p-3.5 text-sm"
                style={{
                  backgroundColor: "var(--surface-subtle)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-control)",
                }}
              >
                {rewriteSuggestion.rewrite ? (
                  <>
                    <p
                      className="text-xs font-medium"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Suggested rewrite — {rewriteSuggestion.reason}
                    </p>
                    <p
                      className="mt-1.5 text-sm"
                      style={{ color: "var(--text)" }}
                    >
                      {rewriteSuggestion.rewrite}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          applySuggestionWithTypewriter(
                            rewriteSuggestion.rewrite
                          )
                        }
                        className="btn-primary h-8 px-3 text-xs"
                      >
                        Use this
                      </button>
                      <button
                        type="button"
                        onClick={() => setRewriteSuggestion(null)}
                        className="btn-secondary h-8 px-3 text-xs"
                      >
                        Dismiss
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between text-xs">
                    <span style={{ color: "var(--text-muted)" }}>
                      {rewriteSuggestion.reason ||
                        "Your comment looks specific."}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRewriteSuggestion(null)}
                      className="btn-ghost h-7 text-xs"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {showWarning && consistencyResult && (
            <motion.div
              variants={slideDown}
              initial="hidden"
              animate="visible"
              exit="exit"
              role="status"
              aria-live="polite"
              className="overflow-hidden p-4 text-sm"
              style={{
                backgroundColor: "var(--warn-bg)",
                border: "1px solid var(--border)",
                borderLeft: "3px solid var(--warn-border)",
                borderRadius: "var(--radius-control)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className="text-sm font-semibold"
                  style={{ color: "var(--warn-text)" }}
                >
                  Scores and comment don&apos;t quite match
                </p>
                <span
                  className="px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--surface)",
                    color: "var(--text-muted)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-pill)",
                  }}
                >
                  AI check
                </span>
              </div>
              <p
                className="mt-1.5 text-[13px]"
                style={{ color: "var(--text)" }}
              >
                {consistencyResult.issue}
              </p>
              {consistencyResult.suggestion && (
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  {consistencyResult.suggestion}
                </p>
              )}
              <div className="mt-3.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDialogOpen(false);
                    commentRef.current?.focus();
                  }}
                  className="btn-secondary"
                >
                  Edit review
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmDialogOpen(true)}
                  className="btn-primary"
                  style={{ backgroundColor: "var(--warn-border)" }}
                >
                  Submit anyway
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ConfirmDialog
          open={confirmDialogOpen}
          title="Submit review with mismatch warning?"
          description={
            consistencyResult?.issue ||
            "The AI check noticed a mismatch between the numeric scores and written comment."
          }
          confirmLabel="Yes, submit review"
          cancelLabel="Go back & edit"
          busy={submitting}
          onCancel={() => setConfirmDialogOpen(false)}
          onConfirm={() => {
            setConfirmDialogOpen(false);
            void saveReview(consistencyResult);
          }}
        />

        {inlineError && (
          <p
            role="alert"
            className="px-3.5 py-2.5 text-[13px]"
            style={{
              backgroundColor: "var(--error-bg)",
              border: "1px solid var(--error-border)",
              color: "var(--error-text)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {inlineError}
          </p>
        )}

        <div className="flex justify-end">
          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={{ scale: 0.98 }}
            className="btn-primary"
          >
            {submitting ? (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {savedCheck
              ? "Saved"
              : submitting
              ? "Saving..."
              : "Submit review"}
          </motion.button>
        </div>
      </form>
    </section>
  );
}
