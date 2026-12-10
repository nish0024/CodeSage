import { NextRequest, NextResponse } from "next/server";
import {
  getMaxFileSizeBytes,
  hasBinaryExtension,
  isLikelyBinaryContent,
} from "@/lib/config";
import {
  getOctokitForSession,
  isValidRepoSegment,
  mapGitHubError,
} from "@/lib/github";
import type { ContentsPayload, RepoTreeItem } from "@/types/codesage";

interface RouteContext {
  params: Promise<{ owner: string; repo: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const octokit = await getOctokitForSession();
    if (!octokit) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in with GitHub." },
        { status: 401 }
      );
    }

    const { owner, repo } = await context.params;
    if (!isValidRepoSegment(owner) || !isValidRepoSegment(repo)) {
      return NextResponse.json(
        { error: "Invalid repository owner or name." },
        { status: 400 }
      );
    }

    const path = request.nextUrl.searchParams.get("path") || "";
    const ref = request.nextUrl.searchParams.get("ref") || undefined;

    const { data } = await octokit.rest.repos.getContent({
      owner,
      repo,
      path,
      ...(ref ? { ref } : {}),
    });

    if (Array.isArray(data)) {
      const items: RepoTreeItem[] = data
        .filter((entry) => entry.type === "dir" || entry.type === "file")
        .map(
          (entry): RepoTreeItem => ({
            name: entry.name,
            path: entry.path,
            type: entry.type === "dir" ? "dir" : "file",
            size: entry.size ?? 0,
          })
        )
        .sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === "dir" ? -1 : 1;
          }
          return a.name.localeCompare(b.name);
        });

      const payload: ContentsPayload = {
        kind: "dir",
        path,
        items,
      };
      return NextResponse.json(payload);
    }

    if (data.type !== "file") {
      return NextResponse.json(
        { error: "Selected item is a submodule or symlink, not a regular file." },
        { status: 400 }
      );
    }

    const maxBytes = getMaxFileSizeBytes();
    const size = data.size ?? 0;

    if (size > maxBytes) {
      const payload: ContentsPayload = {
        kind: "file",
        name: data.name,
        path: data.path,
        size,
        maxBytes,
        tooLarge: true,
        isBinary: false,
        content: null,
        htmlUrl: data.html_url,
      };
      return NextResponse.json(payload);
    }

    if (hasBinaryExtension(data.path)) {
      const payload: ContentsPayload = {
        kind: "file",
        name: data.name,
        path: data.path,
        size,
        maxBytes,
        tooLarge: false,
        isBinary: true,
        content: null,
        htmlUrl: data.html_url,
      };
      return NextResponse.json(payload);
    }

    const rawBase64 = "content" in data && typeof data.content === "string" ? data.content : "";
    const decoded = rawBase64 ? Buffer.from(rawBase64, "base64").toString("utf-8") : "";

    if (isLikelyBinaryContent(decoded)) {
      const payload: ContentsPayload = {
        kind: "file",
        name: data.name,
        path: data.path,
        size,
        maxBytes,
        tooLarge: false,
        isBinary: true,
        content: null,
        htmlUrl: data.html_url,
      };
      return NextResponse.json(payload);
    }

    const payload: ContentsPayload = {
      kind: "file",
      name: data.name,
      path: data.path,
      size,
      maxBytes,
      tooLarge: false,
      isBinary: false,
      content: decoded,
      htmlUrl: data.html_url,
    };

    return NextResponse.json(payload);
  } catch (error) {
    const mapped = mapGitHubError(error);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
