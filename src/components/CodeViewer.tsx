"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, FileCode2, FileWarning } from "lucide-react";
import { detectLanguageLabel, tokenizeCodeLines } from "@/lib/syntax-highlight";
import type { FilePayload } from "@/types/codesage";

interface CodeViewerProps {
  file: FilePayload | null;
  loading: boolean;
  highlightedRange: { start: number; end: number } | null;
  onClearHighlight?: () => void;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb.toFixed(1)} KB`;
}

export function CodeViewer({
  file,
  loading,
  highlightedRange,
  onClearHighlight,
}: CodeViewerProps) {
  const lineRefs = useRef<Map<number, HTMLTableRowElement>>(new Map());
  const [copiedCode, setCopiedCode] = useState(false);

  const tokenizedLines = useMemo(() => {
    if (!file || file.tooLarge || file.isBinary || !file.content) return [];
    return tokenizeCodeLines(file.content, file.path);
  }, [file]);

  const langLabel = useMemo(() => {
    if (!file) return "";
    return detectLanguageLabel(file.path);
  }, [file]);

  useEffect(() => {
    if (!highlightedRange) return;
    const row = lineRefs.current.get(highlightedRange.start);
    if (row) {
      row.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedRange]);

  const handleCopyFile = async () => {
    if (!file?.content) return;
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (loading) {
    return (
      <div
        className="flex flex-1 flex-col gap-2 bg-canvas p-5"
        aria-busy="true"
        aria-label="Loading file content"
      >
        {[72, 48, 84, 60, 90, 42, 68, 54, 78, 36].map((w, idx) => (
          <div key={idx} className="flex items-center gap-4">
            <div className="h-3.5 w-6 shrink-0 animate-pulse rounded bg-elevated" />
            <div
              className="h-3.5 animate-pulse rounded bg-elevated"
              style={{ width: `${w}%` }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (!file) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-canvas p-8 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-panel text-muted">
          <FileCode2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-sm font-semibold text-foreground">
          No file open
        </h2>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-secondary">
          Select a public repository in the Explorer, open any folder, and click a source file to inspect its syntax-highlighted code.
        </p>
        <p className="mt-3 font-mono text-[11px] text-muted">
          Files up to 100 KB are supported for AI review and docs.
        </p>
      </div>
    );
  }

  if (file.tooLarge) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-canvas p-8 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-sm font-semibold text-foreground">
          File exceeds size limit
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-secondary">
          <code className="rounded border border-border bg-panel px-1.5 py-0.5 font-mono text-foreground">
            {file.path}
          </code>{" "}
          is <strong>{formatBytes(file.size)}</strong>, above the{" "}
          <strong>{formatBytes(file.maxBytes)}</strong> safety cap. Choose a smaller source file to inspect and analyze.
        </p>
      </div>
    );
  }

  if (file.isBinary) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-canvas p-8 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-panel text-muted">
          <FileWarning className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-sm font-semibold text-foreground">
          Binary file preview unavailable
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-secondary">
          <code className="rounded border border-border bg-panel px-1.5 py-0.5 font-mono text-foreground">
            {file.path}
          </code>{" "}
          is a binary or media asset. CodeSage reviews and documents text-based source files.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-canvas">
      {/* Sub-bar with language, line count, active line highlight badge, and copy */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-inset px-4 py-1.5 font-mono text-[11px] text-muted">
        <div className="flex items-center gap-3">
          <span>{langLabel}</span>
          <span aria-hidden="true">•</span>
          <span>{tokenizedLines.length} lines</span>
          {highlightedRange && (
            <>
              <span aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-400">
                Highlighted L{highlightedRange.start}
                {highlightedRange.end !== highlightedRange.start
                  ? `–${highlightedRange.end}`
                  : ""}
                {onClearHighlight && (
                  <button
                    type="button"
                    onClick={onClearHighlight}
                    aria-label="Clear line highlight"
                    className="cursor-pointer underline hover:text-amber-300"
                  >
                    clear
                  </button>
                )}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopyFile}
          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-secondary transition-colors hover:bg-hover hover:text-foreground"
        >
          {copiedCode ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              Copy source
            </>
          )}
        </button>
      </div>

      {/* Scrollable Code Table */}
      <div
        tabIndex={0}
        aria-label={`Source code editor view for ${file.path}`}
        className="code-scroll flex-1 overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
      >
        <table className="w-full border-collapse font-mono text-[12.5px] leading-[1.6]">
          <caption className="sr-only">Source code for {file.path}</caption>
          <tbody>
            {tokenizedLines.map((tokens, index) => {
              const lineNumber = index + 1;
              const isHighlighted =
                highlightedRange !== null &&
                lineNumber >= highlightedRange.start &&
                lineNumber <= highlightedRange.end;

              return (
                <tr
                  key={lineNumber}
                  ref={(el) => {
                    if (el) lineRefs.current.set(lineNumber, el);
                    else lineRefs.current.delete(lineNumber);
                  }}
                  className={
                    isHighlighted
                      ? "bg-amber-500/15"
                      : "hover:bg-hover/50"
                  }
                >
                  <td
                    aria-label={`Line ${lineNumber}`}
                    className={`w-12 shrink-0 select-none border-r border-border-subtle px-3 py-0 text-right text-[11px] tabular-nums ${
                      isHighlighted
                        ? "border-l-2 border-l-amber-500 font-semibold text-amber-400"
                        : "text-muted"
                    }`}
                  >
                    {lineNumber}
                  </td>
                  <td className="px-4 py-0 whitespace-pre">
                    {tokens.length > 0
                      ? tokens.map((tok, tokIdx) => (
                          <span key={tokIdx} className={`tok-${tok.type}`}>
                            {tok.text}
                          </span>
                        ))
                      : " "}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
