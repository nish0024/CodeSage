"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  ChevronRight,
  Code2,
  ExternalLink,
  File as FileIcon,
  FileText,
  Folder,
  FolderGit2,
  FolderOpen,
  PanelRight,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import { CodeViewer, formatBytes } from "@/components/CodeViewer";
import { DocsPanel } from "@/components/DocsPanel";
import { ReviewPanel } from "@/components/ReviewPanel";
import type {
  CodeReviewResult,
  ContentsPayload,
  DocsResult,
  FilePayload,
  RepoSummary,
  RepoTreeItem,
} from "@/types/codesage";

type AiTab = "review" | "docs";
type MobilePane = "explorer" | "code" | "inspector";

export function Workspace() {
  const [repos, setRepos] = useState<RepoSummary[]>([]);
  const [reposLoading, setReposLoading] = useState(true);
  const [reposError, setReposError] = useState<string | null>(null);
  const [repoFilter, setRepoFilter] = useState("");

  const [selectedRepo, setSelectedRepo] = useState<RepoSummary | null>(null);
  const [currentPath, setCurrentPath] = useState("");
  const [treeItems, setTreeItems] = useState<RepoTreeItem[]>([]);
  const [treeLoading, setTreeLoading] = useState(false);
  const [treeError, setTreeError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<FilePayload | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [highlightedRange, setHighlightedRange] = useState<{
    start: number;
    end: number;
  } | null>(null);

  const [review, setReview] = useState<CodeReviewResult | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [docs, setDocs] = useState<DocsResult | null>(null);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);

  const [activeAiTab, setActiveAiTab] = useState<AiTab>("review");
  const [mobilePane, setMobilePane] = useState<MobilePane>("explorer");

  const reviewAbortRef = useRef<AbortController | null>(null);
  const docsAbortRef = useRef<AbortController | null>(null);

  const fetchRepos = useCallback(async () => {
    setReposLoading(true);
    setReposError(null);
    try {
      const res = await fetch("/api/repos");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load repositories.");
      }
      setRepos(data.repos ?? []);
    } catch (err) {
      setReposError(
        err instanceof Error ? err.message : "Failed to load repositories."
      );
    } finally {
      setReposLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/repos")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load repositories.");
        }
        if (!cancelled) {
          setRepos(data.repos ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setReposError(
            err instanceof Error ? err.message : "Failed to load repositories."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setReposLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resetAiOutputs = useCallback(() => {
    reviewAbortRef.current?.abort();
    reviewAbortRef.current = null;
    docsAbortRef.current?.abort();
    docsAbortRef.current = null;
    setReview(null);
    setReviewLoading(false);
    setReviewError(null);
    setDocs(null);
    setDocsLoading(false);
    setDocsError(null);
  }, []);

  useEffect(() => {
    return () => {
      reviewAbortRef.current?.abort();
      docsAbortRef.current?.abort();
    };
  }, []);

  const loadDirectory = useCallback(async (repo: RepoSummary, path: string) => {
    setTreeLoading(true);
    setTreeError(null);
    try {
      const params = new URLSearchParams();
      if (path) params.set("path", path);
      if (repo.defaultBranch) params.set("ref", repo.defaultBranch);

      const res = await fetch(
        `/api/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/contents?${params.toString()}`
      );
      const data = (await res.json()) as ContentsPayload & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to load folder contents.");
      }
      if (data.kind === "dir") {
        setCurrentPath(data.path);
        setTreeItems(data.items);
      }
    } catch (err) {
      setTreeError(
        err instanceof Error ? err.message : "Failed to load folder contents."
      );
    } finally {
      setTreeLoading(false);
    }
  }, []);

  const loadFile = useCallback(async (repo: RepoSummary, path: string) => {
    setFileLoading(true);
    setFileError(null);
    setHighlightedRange(null);
    resetAiOutputs();
    setMobilePane("code");
    try {
      const params = new URLSearchParams({ path });
      if (repo.defaultBranch) params.set("ref", repo.defaultBranch);

      const res = await fetch(
        `/api/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/contents?${params.toString()}`
      );
      const data = (await res.json()) as ContentsPayload & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to load file.");
      }
      if (data.kind === "file") {
        setSelectedFile(data);
      }
    } catch (err) {
      setFileError(err instanceof Error ? err.message : "Failed to load file.");
    } finally {
      setFileLoading(false);
    }
  }, [resetAiOutputs]);

  const handleRunReview = async () => {
    if (!selectedFile || !selectedFile.content || !selectedRepo) return;
    reviewAbortRef.current?.abort();
    const controller = new AbortController();
    reviewAbortRef.current = controller;

    setActiveAiTab("review");
    setMobilePane("inspector");
    setReviewLoading(true);
    setReviewError(null);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          filePath: selectedFile.path,
          repoFullName: selectedRepo.fullName,
          content: selectedFile.content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Code review request failed.");
      }
      if (!controller.signal.aborted) {
        setReview(data as CodeReviewResult);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setReviewError(
        err instanceof Error ? err.message : "Code review request failed."
      );
    } finally {
      if (reviewAbortRef.current === controller) {
        reviewAbortRef.current = null;
        setReviewLoading(false);
      }
    }
  };

  const handleGenerateDocs = async () => {
    if (!selectedFile || !selectedFile.content || !selectedRepo) return;
    docsAbortRef.current?.abort();
    const controller = new AbortController();
    docsAbortRef.current = controller;

    setActiveAiTab("docs");
    setMobilePane("inspector");
    setDocsLoading(true);
    setDocsError(null);
    try {
      const res = await fetch("/api/docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          filePath: selectedFile.path,
          repoFullName: selectedRepo.fullName,
          content: selectedFile.content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Documentation generation failed.");
      }
      if (!controller.signal.aborted) {
        setDocs(data as DocsResult);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setDocsError(
        err instanceof Error ? err.message : "Documentation generation failed."
      );
    } finally {
      if (docsAbortRef.current === controller) {
        docsAbortRef.current = null;
        setDocsLoading(false);
      }
    }
  };

  const handleSelectRepo = (repo: RepoSummary) => {
    setSelectedRepo(repo);
    setSelectedFile(null);
    setFileError(null);
    setHighlightedRange(null);
    resetAiOutputs();
    setTreeItems([]);
    loadDirectory(repo, "");
  };

  const handleGoUp = () => {
    if (!selectedRepo || !currentPath) return;
    const parts = currentPath.split("/");
    parts.pop();
    loadDirectory(selectedRepo, parts.join("/"));
  };

  const filteredRepos = useMemo(() => {
    const q = repoFilter.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        (r.language && r.language.toLowerCase().includes(q)) ||
        (r.description && r.description.toLowerCase().includes(q))
    );
  }, [repos, repoFilter]);

  const breadcrumbs = currentPath ? currentPath.split("/") : [];
  const canAnalyzeFile = Boolean(
    selectedFile &&
      !selectedFile.tooLarge &&
      !selectedFile.isBinary &&
      selectedFile.content &&
      selectedFile.content.trim().length > 0
  );

  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col overflow-hidden lg:h-[calc(100vh-3rem)]"
    >
      {/* Mobile / Tablet Pane Switcher */}
      <div
        role="tablist"
        aria-label="Workspace panes"
        className="grid grid-cols-3 border-b border-border bg-panel p-1.5 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "explorer"}
          onClick={() => setMobilePane("explorer")}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
            mobilePane === "explorer"
              ? "bg-elevated text-foreground"
              : "text-muted hover:text-foreground"
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Explorer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "code"}
          onClick={() => setMobilePane("code")}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
            mobilePane === "code"
              ? "bg-elevated text-foreground"
              : "text-muted hover:text-foreground"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          Code
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "inspector"}
          onClick={() => setMobilePane("inspector")}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
            mobilePane === "inspector"
              ? "bg-elevated text-foreground"
              : "text-muted hover:text-foreground"
          }`}
        >
          <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />
          AI ({review?.findings.length ?? 0})
        </button>
      </div>

      {/* 3-Pane IDE Workbench: Left (Repos & Files) | Middle (Code) | Right (Review & Docs) */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LEFT PANE: Repositories & File Explorer */}
        <aside
          aria-label="Repository and file explorer"
          className={`${
            mobilePane === "explorer" ? "flex" : "hidden"
          } min-h-[520px] w-full shrink-0 flex-col border-border bg-panel lg:flex lg:min-h-0 lg:w-72 lg:border-r xl:w-80`}
        >
          {/* Repositories Section */}
          <div className="flex max-h-[44%] min-h-[200px] flex-col border-b border-border">
            <div className="flex items-center justify-between border-b border-border-subtle px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <FolderGit2 className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                <h1 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-secondary">
                  Repositories
                </h1>
              </div>
              <button
                type="button"
                onClick={fetchRepos}
                disabled={reposLoading}
                aria-label="Refresh repositories"
                title="Refresh repositories"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-muted transition-colors hover:bg-hover hover:text-foreground disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${reposLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="border-b border-border-subtle px-2.5 py-2">
              <label htmlFor="repo-search" className="sr-only">
                Filter public repositories
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="repo-search"
                  type="search"
                  value={repoFilter}
                  onChange={(e) => setRepoFilter(e.target.value)}
                  placeholder="Filter public repos…"
                  className="w-full rounded-md border border-border bg-inset py-1.5 pr-2.5 pl-8 text-xs text-foreground placeholder:text-muted focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="code-scroll flex-1 overflow-y-auto p-1.5">
              {reposError ? (
                <div
                  role="alert"
                  className="m-1 rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
                >
                  <p className="leading-relaxed text-secondary">{reposError}</p>
                  <button
                    type="button"
                    onClick={fetchRepos}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-panel px-2 py-1 text-[11px] font-medium text-foreground hover:bg-hover"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              ) : reposLoading ? (
                <div className="space-y-1.5 p-1.5" aria-busy="true" aria-label="Loading repositories">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="h-11 animate-pulse rounded-md bg-elevated"
                    />
                  ))}
                </div>
              ) : filteredRepos.length === 0 ? (
                <div className="p-4 text-center">
                  <p className="text-xs text-muted">
                    {repos.length === 0
                      ? "No public repositories found."
                      : "No repositories match your filter."}
                  </p>
                  {repoFilter && (
                    <button
                      type="button"
                      onClick={() => setRepoFilter("")}
                      className="mt-2 cursor-pointer font-mono text-[11px] text-[var(--accent-text)] hover:underline"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {filteredRepos.map((repo) => {
                    const isSelected = selectedRepo?.id === repo.id;
                    return (
                      <li key={repo.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectRepo(repo)}
                          aria-current={isSelected ? "true" : undefined}
                          className={`flex w-full cursor-pointer flex-col rounded-md px-2.5 py-2 text-left transition-colors ${
                            isSelected
                              ? "border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-foreground"
                              : "border border-transparent hover:bg-hover"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-medium text-foreground">
                              {repo.name}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-muted">
                              <Star className="h-2.5 w-2.5" aria-hidden="true" />
                              {repo.stars}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] text-muted">
                              {repo.description || repo.fullName}
                            </span>
                            {repo.language && (
                              <span className="shrink-0 rounded border border-border-subtle bg-inset px-1.5 py-0 font-mono text-[10px] text-secondary">
                                {repo.language}
                              </span>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* File Tree Section */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-border-subtle px-3.5 py-2">
              <h2 className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-secondary">
                {selectedRepo ? selectedRepo.name : "Files"}
              </h2>
              {selectedRepo && currentPath && (
                <button
                  type="button"
                  onClick={handleGoUp}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-secondary transition-colors hover:bg-hover hover:text-foreground"
                >
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  Up
                </button>
              )}
            </div>

            {selectedRepo && (
              <nav
                aria-label="Folder breadcrumbs"
                className="flex flex-wrap items-center gap-1 border-b border-border-subtle bg-inset px-3 py-1.5 font-mono text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => loadDirectory(selectedRepo, "")}
                  className="cursor-pointer text-[var(--accent-text)] hover:underline"
                >
                  root
                </button>
                {breadcrumbs.map((segment, idx) => {
                  const targetPath = breadcrumbs.slice(0, idx + 1).join("/");
                  return (
                    <span key={targetPath} className="inline-flex items-center gap-1">
                      <ChevronRight className="h-3 w-3 text-muted" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => loadDirectory(selectedRepo, targetPath)}
                        className="cursor-pointer text-secondary hover:text-foreground hover:underline"
                      >
                        {segment}
                      </button>
                    </span>
                  );
                })}
              </nav>
            )}

            <div className="code-scroll flex-1 overflow-y-auto p-1.5">
              {!selectedRepo ? (
                <p className="p-6 text-center text-xs text-muted">
                  Choose a repository above to browse its files.
                </p>
              ) : treeError ? (
                <div
                  role="alert"
                  className="m-1 rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs"
                >
                  <p className="text-secondary">{treeError}</p>
                  <button
                    type="button"
                    onClick={() => loadDirectory(selectedRepo, currentPath)}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-panel px-2 py-1 text-[11px] font-medium text-foreground hover:bg-hover"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              ) : treeLoading ? (
                <div className="space-y-1.5 p-1.5" aria-busy="true" aria-label="Loading files">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-7 animate-pulse rounded bg-elevated"
                    />
                  ))}
                </div>
              ) : treeItems.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted">
                  This folder is empty.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {treeItems.map((item) => {
                    const isActiveFile =
                      item.type === "file" && selectedFile?.path === item.path;
                    return (
                      <li key={item.path}>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.type === "dir") {
                              loadDirectory(selectedRepo, item.path);
                            } else {
                              loadFile(selectedRepo, item.path);
                            }
                          }}
                          aria-current={isActiveFile ? "true" : undefined}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                            isActiveFile
                              ? "bg-[var(--accent-soft)] font-medium text-foreground"
                              : "text-secondary hover:bg-hover hover:text-foreground"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {item.type === "dir" ? (
                              <Folder
                                className="h-3.5 w-3.5 shrink-0 text-amber-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <FileIcon
                                className="h-3.5 w-3.5 shrink-0 text-muted"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate font-mono text-[11.5px]">
                              {item.name}
                            </span>
                          </span>
                          {item.type === "file" && (
                            <span className="shrink-0 font-mono text-[10px] text-muted">
                              {formatBytes(item.size)}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </aside>

        {/* MIDDLE PANE: Code Viewer */}
        <section
          aria-label="Code viewer"
          className={`${
            mobilePane === "code" ? "flex" : "hidden"
          } min-h-[520px] min-w-0 flex-1 flex-col bg-canvas lg:flex lg:min-h-0`}
        >
          {/* Editor Tab Header + Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-panel px-4 py-2">
            <div className="min-w-0 flex-1">
              {selectedFile ? (
                <div className="flex flex-wrap items-center gap-2">
                  <code className="truncate font-mono text-xs font-medium text-foreground">
                    {selectedRepo?.fullName}/{selectedFile.path}
                  </code>
                  <span className="rounded border border-border bg-inset px-1.5 py-0.5 font-mono text-[10px] text-muted">
                    {formatBytes(selectedFile.size)}
                  </span>
                  {selectedFile.htmlUrl && (
                    <a
                      href={selectedFile.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--accent-text)] hover:underline"
                    >
                      GitHub
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ) : (
                <span className="font-mono text-xs text-muted">
                  {selectedRepo ? selectedRepo.fullName : "Select a repository"}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunReview}
                disabled={!canAnalyzeFile || reviewLoading}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {reviewLoading ? "Reviewing…" : "Review"}
              </button>

              <button
                type="button"
                onClick={handleGenerateDocs}
                disabled={!canAnalyzeFile || docsLoading}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border-strong bg-elevated px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FileText className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                {docsLoading ? "Generating…" : "Generate docs"}
              </button>
            </div>
          </div>

          {fileError && (
            <div
              role="alert"
              className="m-4 flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span className="text-secondary">{fileError}</span>
            </div>
          )}

          <CodeViewer
            file={selectedFile}
            loading={fileLoading}
            highlightedRange={highlightedRange}
            onClearHighlight={() => setHighlightedRange(null)}
          />
        </section>

        {/* RIGHT PANE: Review & Docs Inspector */}
        <aside
          aria-label="Review and documentation inspector"
          className={`${
            mobilePane === "inspector" ? "flex" : "hidden"
          } min-h-[520px] w-full shrink-0 flex-col border-border bg-panel lg:flex lg:min-h-0 lg:w-[390px] lg:border-l xl:w-[430px]`}
        >
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <div role="tablist" aria-label="Inspector mode" className="flex gap-1">
              <button
                type="button"
                role="tab"
                id="tab-review"
                aria-controls="panel-review"
                aria-selected={activeAiTab === "review"}
                onClick={() => setActiveAiTab("review")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeAiTab === "review"
                    ? "bg-elevated text-foreground"
                    : "text-muted hover:bg-hover hover:text-foreground"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Review
                {review && (
                  <span className="rounded border border-border bg-inset px-1.5 py-0 font-mono text-[10px] text-secondary">
                    {review.findings.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                id="tab-docs"
                aria-controls="panel-docs"
                aria-selected={activeAiTab === "docs"}
                onClick={() => setActiveAiTab("docs")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeAiTab === "docs"
                    ? "bg-elevated text-foreground"
                    : "text-muted hover:bg-hover hover:text-foreground"
                }`}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Docs
              </button>
            </div>

            {review && activeAiTab === "review" && (
              <span className="font-mono text-[11px] font-semibold text-secondary">
                {review.score}/10
              </span>
            )}
          </div>

          <div
            role="tabpanel"
            id={activeAiTab === "review" ? "panel-review" : "panel-docs"}
            aria-labelledby={activeAiTab === "review" ? "tab-review" : "tab-docs"}
            className="flex min-h-0 flex-1 flex-col"
          >
            {activeAiTab === "review" ? (
              <ReviewPanel
                review={review}
                loading={reviewLoading}
                error={reviewError}
                canRun={canAnalyzeFile}
                onRunReview={handleRunReview}
                onSelectLines={(start, end) => {
                  setHighlightedRange({ start, end });
                  setMobilePane("code");
                }}
              />
            ) : (
              <DocsPanel
                docs={docs}
                loading={docsLoading}
                error={docsError}
                fileName={selectedFile?.name ?? null}
                canRun={canAnalyzeFile}
                onGenerateDocs={handleGenerateDocs}
              />
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
