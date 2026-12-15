import { afterEach, describe, expect, it } from "vitest";
import { ApiError } from "@google/genai";
import {
  addLineNumbers,
  createGeminiClient,
  mapGeminiError,
  resolveGeminiModel,
} from "./gemini";
import { DEFAULT_GEMINI_MODEL } from "./config";

describe("addLineNumbers", () => {
  it("prepends 1-based line numbers to multi-line code", () => {
    expect(addLineNumbers("const a = 1;\nconst b = 2;")).toBe(
      "1 | const a = 1;\n2 | const b = 2;"
    );
  });

  it("handles a single line", () => {
    expect(addLineNumbers("return true;")).toBe("1 | return true;");
  });

  it("handles an empty string", () => {
    expect(addLineNumbers("")).toBe("1 | ");
  });
});

describe("mapGeminiError", () => {
  it("maps MISSING_GEMINI_API_KEY to 500 with config guidance", () => {
    const result = mapGeminiError(new Error("MISSING_GEMINI_API_KEY"));
    expect(result.status).toBe(500);
    expect(result.message).toContain("GEMINI_API_KEY");
  });

  it("maps rate limit / 429 errors to 429", () => {
    expect(mapGeminiError({ status: 429, message: "Too many requests" }).status).toBe(429);
    expect(mapGeminiError(new Error("RESOURCE_EXHAUSTED: quota exceeded")).status).toBe(429);
  });

  it("maps auth errors (401/403 or api key) to 401", () => {
    expect(mapGeminiError({ status: 403, message: "Forbidden" }).status).toBe(401);
    expect(mapGeminiError(new Error("API key not valid")).status).toBe(401);
  });

  it("maps 503 / overloaded errors to 503", () => {
    expect(mapGeminiError({ status: 503, message: "Service unavailable" }).status).toBe(503);
    expect(mapGeminiError(new Error("The model is overloaded")).status).toBe(503);
  });

  it("preserves ApiError 4xx/5xx status when not matched by special cases", () => {
    const err = new ApiError({ message: "Bad request payload", status: 400 });
    expect(mapGeminiError(err)).toEqual({
      status: 400,
      message: "Bad request payload",
    });
  });

  it("falls back to 500 for unknown errors", () => {
    expect(mapGeminiError(new Error("Unexpected failure"))).toEqual({
      status: 500,
      message: "Unexpected failure",
    });
  });
});

describe("createGeminiClient & resolveGeminiModel", () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalApiKey;

    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
  });

  it("throws MISSING_GEMINI_API_KEY when GEMINI_API_KEY is unset or blank", () => {
    delete process.env.GEMINI_API_KEY;
    expect(() => createGeminiClient()).toThrow("MISSING_GEMINI_API_KEY");

    process.env.GEMINI_API_KEY = "   ";
    expect(() => createGeminiClient()).toThrow("MISSING_GEMINI_API_KEY");
  });

  it("uses DEFAULT_GEMINI_MODEL when GEMINI_MODEL is unset", () => {
    delete process.env.GEMINI_MODEL;
    expect(resolveGeminiModel()).toBe(DEFAULT_GEMINI_MODEL);
  });

  it("uses trimmed GEMINI_MODEL when set", () => {
    process.env.GEMINI_MODEL = "  gemini-2.5-pro  ";
    expect(resolveGeminiModel()).toBe("gemini-2.5-pro");
  });
});
