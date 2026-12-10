export interface RepoSummary {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  description: string | null;
  language: string | null;
  stars: number;
  updatedAt: string | null;
  defaultBranch: string;
  htmlUrl: string;
}

export interface RepoTreeItem {
  name: string;
  path: string;
  type: "file" | "dir";
  size: number;
}

export interface FilePayload {
  kind: "file";
  name: string;
  path: string;
  size: number;
  maxBytes: number;
  tooLarge: boolean;
  isBinary: boolean;
  content: string | null;
  htmlUrl: string | null;
}

export interface DirPayload {
  kind: "dir";
  path: string;
  items: RepoTreeItem[];
}

export type ContentsPayload = DirPayload | FilePayload;

export type FindingSeverity = "critical" | "high" | "medium" | "low" | "info";
export type FindingCategory = "bug" | "security" | "improvement";

export interface ReviewFinding {
  category: FindingCategory;
  severity: FindingSeverity;
  lineStart: number | null;
  lineEnd: number | null;
  title: string;
  description: string;
  suggestedFix: string;
}

export interface CodeReviewResult {
  score: number;
  summary: string;
  findings: ReviewFinding[];
  model: string;
}

export interface DocsResult {
  markdown: string;
  model: string;
}
