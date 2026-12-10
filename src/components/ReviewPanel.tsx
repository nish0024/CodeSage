"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  Lightbulb,
  OctagonAlert,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type {
  CodeReviewResult,
  FindingCategory,
  FindingSeverity,
} from "@/types/codesage";

interface ReviewPanelProps {
  review: CodeReviewResult | null;
  loading: boolean;
  error: string | null;
  canRun: boolean;
  onRunReview: () => void;
  onSelectLines: (start: number, end: number) => void;
}

const SEVERITY_STYLES: Record<
  FindingSeverity,
  {
    label: string;
    borderLeft: string;
    badge: string;
    icon: typeof OctagonAlert;
  }
> = {
  critical: {
    label: "CRITICAL",
    borderLeft: "border-l-rose-500",
    badge: "border-rose-500/35 bg-rose-500/12 text-rose-400",
    icon: OctagonAlert,
  },
  high: {
    label: "HIGH",
    borderLeft: "border-l-orange-500",
    badge: "border-orange-500/35 bg-orange-500/12 text-orange-400",
    icon: AlertTriangle,
  },
  medium: {
    label: "MEDIUM",
    borderLeft: "border-l-amber-500",
    badge: "border-amber-500/35 bg-amber-500/12 text-amber-400",
    icon: AlertCircle,
  },
  low: {
    label: "LOW",
    borderLeft: "border-l-sky-500",
    badge: "border-sky-500/35 bg-sky-500/12 text-sky-400",
    icon: Info,
  },
  info: {
    label: "INFO",
    borderLeft: "border-l-slate-400",
    badge: "border-border-strong bg-elevated text-secondary",
    icon: Info,
  },
};

const CATEGORY_META: Record<
  FindingCategory,
  { label: string; icon: typeof Bug }
> = {
  bug: { label: "Bug", icon: Bug },
  security: { label: "Security", icon: ShieldAlert },
  improvement: { label: "Improvement", icon: Lightbulb },
};

function getScoreMeta(score: number): {
  label: string;
  stroke: string;
  text: string;
  pill: string;
} {
  if (score >= 8) {
    return {
      label: "Healthy",
      stroke: "#10b981",
      text: "text-emerald-400",
      pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    };
  }
  if (score >= 5) {
    return {
      label: "Needs Attention",
      stroke: "#f59e0b",
      text: "text-amber-400",
      pill: "border-amber-500/30 bg-amber-500/10 text-amber-400",
    };
  }
  return {
    label: "Action Required",
    stroke: "#f43f5e",
    text: "text-rose-400",
    pill: "border-rose-500/30 bg-rose-500/10 text-rose-400",
  };
}

export function ReviewPanel({
  review,
  loading,
  error,
  canRun,
  onRunReview,
  onSelectLines,
}: ReviewPanelProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<FindingCategory | "all">("all");

  const counts = useMemo(() => {
    if (!review) return { bug: 0, security: 0, improvement: 0 };
    return review.findings.reduce(
      (acc, f) => {
        acc[f.category] += 1;
        return acc;
      },
      { bug: 0, security: 0, improvement: 0 }
    );
  }, [review]);

  const visibleFindings = useMemo(() => {
    if (!review) return [];
    if (categoryFilter === "all") return review.findings;
    return review.findings.filter((f) => f.category === categoryFilter);
  }, [review, categoryFilter]);

  const handleCopyFix = async (index: number, fix: string) => {
    try {
      await navigator.clipboard.writeText(fix);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (loading) {
    return (
      <div
        className="space-y-4 p-4"
        aria-busy="true"
        aria-label="Running AI code review"
      >
        <div className="flex items-center gap-4 rounded-lg border border-border bg-inset p-4">
          <div className="h-14 w-14 shrink-0 animate-pulse rounded-full bg-elevated" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/2 animate-pulse rounded bg-elevated" />
            <div className="h-3 w-full animate-pulse rounded bg-elevated" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-elevated" />
          </div>
        </div>
        <div className="h-28 animate-pulse rounded-lg border border-border bg-inset" />
        <div className="h-28 animate-pulse rounded-lg border border-border bg-inset" />
        <p className="text-center font-mono text-[11px] text-muted">
          Analyzing code for bugs, security risks, and improvements…
        </p>
      </div>
    );
  }

  if (error) {
    const isRateLimit = error.includes("429") || error.toLowerCase().includes("rate limit");
    return (
      <div className="p-4">
        <div
          role="alert"
          className={`rounded-lg border p-4 text-xs ${
            isRateLimit
              ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
              : "border-rose-500/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {isRateLimit ? (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            )}
            <div className="flex-1">
              <p className="font-semibold text-foreground">
                {isRateLimit ? "Rate limit reached (429)" : "Review failed"}
              </p>
              <p className="mt-1 leading-relaxed text-secondary">{error}</p>
              {canRun && (
                <button
                  type="button"
                  onClick={onRunReview}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-panel px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-hover"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Try again
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-inset text-muted">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-xs font-semibold text-foreground">
          AI Code Review
        </h3>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-secondary">
          Scan the open file for bugs, security issues, and maintainability improvements with line numbers and a score out of 10.
        </p>
        <button
          type="button"
          onClick={onRunReview}
          disabled={!canRun}
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Run Code Review
        </button>
      </div>
    );
  }

  const scoreMeta = getScoreMeta(review.score);
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(10, review.score)) / 10);

  return (
    <div className="code-scroll flex-1 space-y-4 overflow-y-auto p-4">
      {/* Prominent Score Card */}
      <div className="rounded-lg border border-border bg-inset p-4">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke="var(--border-default)"
                strokeWidth="5"
              />
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke={scoreMeta.stroke}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-mono text-base font-bold tabular-nums ${scoreMeta.text}`}>
                {review.score}
              </span>
              <span className="font-mono text-[9px] text-muted">/ 10</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${scoreMeta.pill}`}
              >
                {scoreMeta.label}
              </span>
              <span className="font-mono text-[10px] text-muted">{review.model}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-secondary">
              {review.summary}
            </p>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      {review.findings.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter findings by category">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            aria-pressed={categoryFilter === "all"}
            className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${
              categoryFilter === "all"
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "border-border bg-inset text-secondary hover:bg-hover"
            }`}
          >
            All ({review.findings.length})
          </button>
          {(["bug", "security", "improvement"] as FindingCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              aria-pressed={categoryFilter === cat}
              className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${
                categoryFilter === cat
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : "border-border bg-inset text-secondary hover:bg-hover"
              }`}
            >
              {CATEGORY_META[cat].label} ({counts[cat]})
            </button>
          ))}
        </div>
      )}

      {/* Findings List */}
      {review.findings.length === 0 ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <div>
            <p className="font-semibold text-foreground">No issues detected</p>
            <p className="mt-0.5 text-secondary">
              This file passed automated review without notable bugs or security risks.
            </p>
          </div>
        </div>
      ) : visibleFindings.length === 0 ? (
        <p className="rounded-lg border border-border bg-inset p-4 text-center text-xs text-muted">
          No findings in this category.
        </p>
      ) : (
        <ul className="space-y-3">
          {visibleFindings.map((finding, idx) => {
            const sev = SEVERITY_STYLES[finding.severity];
            const SevIcon = sev.icon;
            const cat = CATEGORY_META[finding.category];
            const CatIcon = cat.icon;
            const lineLabel =
              finding.lineStart !== null
                ? finding.lineEnd && finding.lineEnd !== finding.lineStart
                  ? `L${finding.lineStart}–${finding.lineEnd}`
                  : `L${finding.lineStart}`
                : "File";

            return (
              <li
                key={`${finding.title}-${idx}`}
                className={`rounded-lg border border-border border-l-[3px] ${sev.borderLeft} bg-inset p-3.5`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <CatIcon className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
                    <span className="text-xs font-semibold text-foreground">
                      {finding.title}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold ${sev.badge}`}
                    >
                      <SevIcon className="h-2.5 w-2.5" aria-hidden="true" />
                      {sev.label}
                    </span>

                    {finding.lineStart !== null ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectLines(
                            finding.lineStart!,
                            finding.lineEnd ?? finding.lineStart!
                          )
                        }
                        title="Jump to lines in code viewer"
                        className="cursor-pointer rounded border border-border-strong bg-panel px-1.5 py-0.5 font-medium text-foreground transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                      >
                        {lineLabel}
                      </button>
                    ) : (
                      <span className="rounded border border-border bg-panel px-1.5 py-0.5 text-muted">
                        {lineLabel}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-secondary">
                  {finding.description}
                </p>

                <div className="mt-3 overflow-hidden rounded-md border border-border bg-canvas">
                  <div className="flex items-center justify-between border-b border-border-subtle bg-panel px-2.5 py-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      Suggested fix
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyFix(idx, finding.suggestedFix)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-secondary transition-colors hover:bg-hover hover:text-foreground"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="code-scroll overflow-x-auto p-2.5 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-foreground">
                    {finding.suggestedFix}
                  </pre>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
