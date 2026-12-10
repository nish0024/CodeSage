import { ApiError, GoogleGenAI } from "@google/genai";
import { getGeminiModel } from "@/lib/config";

export function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_API_KEY");
  }
  return new GoogleGenAI({ apiKey });
}

export function resolveGeminiModel(): string {
  return getGeminiModel();
}

export function addLineNumbers(content: string): string {
  return content
    .split("\n")
    .map((line, index) => `${index + 1} | ${line}`)
    .join("\n");
}

export function mapGeminiError(error: unknown): { status: number; message: string } {
  if (error instanceof Error && error.message === "MISSING_GEMINI_API_KEY") {
    return {
      status: 500,
      message:
        "GEMINI_API_KEY is not configured on the server. Add it to your environment variables to use AI features.",
    };
  }

  const status =
    error instanceof ApiError
      ? error.status
      : typeof (error as { status?: unknown })?.status === "number"
        ? ((error as { status: number }).status)
        : 500;

  const rawMessage = error instanceof Error ? error.message : String(error ?? "");
  const lower = rawMessage.toLowerCase();

  if (
    status === 429 ||
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    return {
      status: 429,
      message:
        "AI rate limit reached (429). The Gemini free-tier quota is temporarily exhausted — please wait about 30–60 seconds and try again.",
    };
  }

  if (status === 401 || status === 403 || lower.includes("api key")) {
    return {
      status: 401,
      message:
        "Gemini API authentication failed. Please check that GEMINI_API_KEY is valid on the server.",
    };
  }

  if (status === 503 || lower.includes("overloaded") || lower.includes("unavailable")) {
    return {
      status: 503,
      message:
        "Gemini is temporarily busy (503). Please try again in a few seconds.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || "Failed to generate AI response.",
  };
}
