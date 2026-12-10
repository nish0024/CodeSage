import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getMaxFileSizeBytes, isLikelyBinaryContent } from "@/lib/config";

export interface ValidatedFilePayload {
  filePath: string;
  repoFullName: string;
  content: string;
}

type ValidationResult =
  | { ok: true; data: ValidatedFilePayload }
  | { ok: false; response: NextResponse };

interface FileAnalysisRequestBody {
  filePath?: unknown;
  repoFullName?: unknown;
  content?: unknown;
}

/**
 * Validates session authentication, JSON payload shape, non-binary text content,
 * and configured MAX_FILE_SIZE_BYTES before sending source code to Gemini.
 */
export async function validateFileAnalysisRequest(
  request: NextRequest
): Promise<ValidationResult> {
  const session = await auth();
  if (!session?.accessToken) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized. Please sign in with GitHub." },
        { status: 401 }
      ),
    };
  }

  const body = (await request.json().catch(() => null)) as FileAnalysisRequestBody | null;
  if (!body || typeof body.content !== "string" || typeof body.filePath !== "string") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Missing required fields: filePath and content." },
        { status: 400 }
      ),
    };
  }

  const content = body.content;
  const filePath = body.filePath.trim();
  const repoFullName =
    typeof body.repoFullName === "string" && body.repoFullName.trim()
      ? body.repoFullName.trim()
      : "repository";

  if (!filePath || !content.trim()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "The selected file is empty and cannot be analyzed." },
        { status: 400 }
      ),
    };
  }

  if (isLikelyBinaryContent(content)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Binary files cannot be analyzed." },
        { status: 400 }
      ),
    };
  }

  const maxBytes = getMaxFileSizeBytes();
  const byteLength = Buffer.byteLength(content, "utf-8");
  if (byteLength > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `File size (${(byteLength / 1024).toFixed(1)} KB) exceeds the ${(maxBytes / 1024).toFixed(1)} KB limit.`,
        },
        { status: 413 }
      ),
    };
  }

  return {
    ok: true,
    data: { filePath, repoFullName, content },
  };
}
