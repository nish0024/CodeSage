"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Download,
  Eye,
  FileCode,
  FileText,
  RotateCcw,
} from "lucide-react";
import type { DocsResult } from "@/types/codesage";

interface DocsPanelProps {
  docs: DocsResult | null;
  loading: boolean;
  error: string | null;
  fileName: string | null;
  canRun: boolean;
  onGenerateDocs: () => void;
}

export function DocsPanel({
  docs,
  loading,
  error,
  fileName,
  canRun,
  onGenerateDocs,
}: DocsPanelProps) {
  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!docs) return;
    try {
      await navigator.clipboard.writeText(docs.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownload = () => {
    if (!docs) return;
    const baseName = fileName
      ? fileName.replace(/[^A-Za-z0-9._-]/g, "_")
      : "documentation";
    const downloadName = `${baseName}.docs.md`;
    const blob = new Blob([docs.markdown], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div
        className="space-y-3 p-4"
        aria-busy="true"
        aria-label="Generating Markdown documentation"
      >
        <div className="h-5 w-2/3 animate-pulse rounded bg-elevated" />
        <div className="h-3.5 w-full animate-pulse rounded bg-elevated" />
        <div className="h-3.5 w-5/6 animate-pulse rounded bg-elevated" />
        <div className="h-24 w-full animate-pulse rounded-lg border border-border bg-inset" />
        <div className="h-3.5 w-3/4 animate-pulse rounded bg-elevated" />
        <p className="pt-2 text-center font-mono text-[11px] text-muted">
          Generating structured Markdown documentation…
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
                {isRateLimit
                  ? "Rate limit reached (429)"
                  : "Documentation generation failed"}
              </p>
              <p className="mt-1 leading-relaxed text-secondary">{error}</p>
              {canRun && (
                <button
                  type="button"
                  onClick={onGenerateDocs}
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

  if (!docs) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-inset text-muted">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-xs font-semibold text-foreground">
          Markdown Documentation
        </h3>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-secondary">
          Generate clean GitHub-flavored Markdown docs for this file with exports, usage notes, copy, and one-click `.md` download.
        </p>
        <button
          type="button"
          onClick={onGenerateDocs}
          disabled={!canRun}
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-strong bg-elevated px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          <FileText className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          Generate Docs
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-inset px-3 py-2">
        <div
          className="inline-flex rounded-md border border-border bg-panel p-0.5"
          role="group"
          aria-label="Markdown view mode"
        >
          <button
            type="button"
            onClick={() => setViewMode("preview")}
            aria-pressed={viewMode === "preview"}
            className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
              viewMode === "preview"
                ? "bg-elevated text-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => setViewMode("raw")}
            aria-pressed={viewMode === "raw"}
            className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
              viewMode === "raw"
                ? "bg-elevated text-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            <FileCode className="h-3 w-3" aria-hidden="true" />
            Raw
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-panel px-2.5 py-1 text-[11px] font-medium text-secondary transition-colors hover:border-border-strong hover:bg-hover hover:text-foreground"
          >
            {copied ? (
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
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-panel px-2.5 py-1 text-[11px] font-medium text-secondary transition-colors hover:border-border-strong hover:bg-hover hover:text-foreground"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            Download .md
          </button>
        </div>
      </div>

      {/* Rendered Markdown or Raw Source */}
      <div className="code-scroll flex-1 overflow-y-auto p-4">
        <p className="mb-3 font-mono text-[10px] text-muted">
          Generated with {docs.model}
        </p>

        {viewMode === "raw" ? (
          <pre className="code-scroll overflow-x-auto rounded-lg border border-border bg-inset p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">
            {docs.markdown}
          </pre>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed text-secondary">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h1 className="border-b border-border pb-1.5 text-sm font-semibold text-foreground">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="pt-2 text-xs font-semibold uppercase tracking-wide text-foreground">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="pt-1 text-xs font-semibold text-foreground">
                    {children}
                  </h3>
                ),
                p: ({ children }) => <p className="leading-relaxed">{children}</p>,
                ul: ({ children }) => (
                  <ul className="list-disc space-y-1 pl-5">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal space-y-1 pl-5">{children}</ol>
                ),
                code: ({ className, children }) => {
                  const isBlock = Boolean(className);
                  if (isBlock) {
                    return (
                      <code className="block font-mono text-[11px] leading-relaxed text-foreground">
                        {children}
                      </code>
                    );
                  }
                  return (
                    <code className="rounded border border-border-subtle bg-inset px-1 py-0.5 font-mono text-[11px] text-[var(--accent-text)]">
                      {children}
                    </code>
                  );
                },
                pre: ({ children }) => (
                  <pre className="code-scroll overflow-x-auto rounded-md border border-border bg-inset p-3 font-mono text-[11px]">
                    {children}
                  </pre>
                ),
                table: ({ children }) => (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-border text-left text-[11px]">
                      {children}
                    </table>
                  </div>
                ),
                th: ({ children }) => (
                  <th className="border border-border bg-inset px-2.5 py-1.5 font-semibold text-foreground">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="border border-border px-2.5 py-1.5">{children}</td>
                ),
              }}
            >
              {docs.markdown}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
