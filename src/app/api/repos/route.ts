import { NextResponse } from "next/server";
import { getOctokitForSession, mapGitHubError } from "@/lib/github";
import type { RepoSummary } from "@/types/codesage";

export async function GET() {
  try {
    const octokit = await getOctokitForSession();
    if (!octokit) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in with GitHub." },
        { status: 401 }
      );
    }

    const { data } = await octokit.rest.repos.listForAuthenticatedUser({
      visibility: "public",
      sort: "updated",
      per_page: 100,
    });

    const repos: RepoSummary[] = data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      owner: repo.owner.login,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      updatedAt: repo.updated_at,
      defaultBranch: repo.default_branch,
      htmlUrl: repo.html_url,
    }));

    return NextResponse.json({ repos });
  } catch (error) {
    const mapped = mapGitHubError(error);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
