import { Octokit } from "@octokit/rest";
import { auth } from "@/auth";

export async function getOctokitForSession(): Promise<Octokit | null> {
  const session = await auth();
  if (!session?.accessToken) {
    return null;
  }
  return new Octokit({ auth: session.accessToken });
}

interface HttpErrorLike {
  status?: number;
  message?: string;
  response?: {
    headers?: Record<string, string | number | undefined>;
  };
}

export function mapGitHubError(error: unknown): { status: number; message: string } {
  const err = error as HttpErrorLike;
  const status = typeof err?.status === "number" ? err.status : 500;
  const remaining = err?.response?.headers?.["x-ratelimit-remaining"];

  if (status === 401) {
    return {
      status: 401,
      message: "Your GitHub session expired or is invalid. Please sign out and sign in again.",
    };
  }

  if (status === 429 || (status === 403 && String(remaining) === "0")) {
    return {
      status: 429,
      message: "GitHub API rate limit reached (429). Please wait a minute and try again.",
    };
  }

  if (status === 403) {
    return {
      status: 403,
      message:
        "Access denied by GitHub. CodeSage only requests default scopes for public repositories.",
    };
  }

  if (status === 404) {
    return {
      status: 404,
      message: "Repository or file not found. Make sure the repository is public.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: err?.message || "Failed to fetch data from GitHub.",
  };
}

const SAFE_GITHUB_SLUG = /^[A-Za-z0-9_.-]+$/;

export function isValidRepoSegment(value: string): boolean {
  return value.length > 0 && value.length <= 100 && SAFE_GITHUB_SLUG.test(value);
}
