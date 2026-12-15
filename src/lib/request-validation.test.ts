import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockAuth = vi.fn();

vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

import { validateFileAnalysisRequest } from "./request-validation";

function makeRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("validateFileAnalysisRequest", () => {
  const originalMaxBytes = process.env.MAX_FILE_SIZE_BYTES;

  beforeEach(() => {
    mockAuth.mockReset();
    mockAuth.mockResolvedValue({ accessToken: "test-token" });
  });

  afterEach(() => {
    if (originalMaxBytes === undefined) delete process.env.MAX_FILE_SIZE_BYTES;
    else process.env.MAX_FILE_SIZE_BYTES = originalMaxBytes;
  });

  it("returns 401 when the user is not authenticated", async () => {
    mockAuth.mockResolvedValue(null);
    const res = await validateFileAnalysisRequest(
      makeRequest({ filePath: "src/index.ts", content: "const x = 1;" })
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(401);
    }
  });

  it("returns 400 when JSON is invalid or required fields are missing", async () => {
    const invalidJson = await validateFileAnalysisRequest(makeRequest("{not-json"));
    expect(invalidJson.ok).toBe(false);
    if (!invalidJson.ok) expect(invalidJson.response.status).toBe(400);

    const missingFields = await validateFileAnalysisRequest(makeRequest({ filePath: "a.ts" }));
    expect(missingFields.ok).toBe(false);
    if (!missingFields.ok) expect(missingFields.response.status).toBe(400);
  });

  it("returns 400 when filePath or content is empty/whitespace", async () => {
    const res = await validateFileAnalysisRequest(
      makeRequest({ filePath: "  ", content: "   \n  " })
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(400);
    }
  });

  it("returns 400 when content contains null bytes (binary)", async () => {
    const res = await validateFileAnalysisRequest(
      makeRequest({ filePath: "image.bin", content: "abc\u0000def" })
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(400);
    }
  });

  it("returns 413 when content exceeds MAX_FILE_SIZE_BYTES", async () => {
    process.env.MAX_FILE_SIZE_BYTES = "10";
    const res = await validateFileAnalysisRequest(
      makeRequest({ filePath: "big.ts", content: "12345678901" })
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(413);
    }
  });

  it("returns validated payload with trimmed fields and default repoFullName", async () => {
    const res = await validateFileAnalysisRequest(
      makeRequest({ filePath: "  src/app.ts  ", content: "export const ok = true;" })
    );
    expect(res).toEqual({
      ok: true,
      data: {
        filePath: "src/app.ts",
        repoFullName: "repository",
        content: "export const ok = true;",
      },
    });
  });
});
