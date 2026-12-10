import { NextRequest, NextResponse } from "next/server";
import { Type, type Schema } from "@google/genai";
import {
  addLineNumbers,
  createGeminiClient,
  mapGeminiError,
  resolveGeminiModel,
} from "@/lib/gemini";
import { validateFileAnalysisRequest } from "@/lib/request-validation";
import type {
  CodeReviewResult,
  FindingCategory,
  FindingSeverity,
  ReviewFinding,
} from "@/types/codesage";

const reviewResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.NUMBER,
      description: "Overall code quality score from 1 (very poor) to 10 (excellent).",
    },
    summary: {
      type: Type.STRING,
      description: "Concise 2-3 sentence summary of the code quality and main takeaways.",
    },
    findings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: ["bug", "security", "improvement"],
          },
          severity: {
            type: Type.STRING,
            enum: ["critical", "high", "medium", "low", "info"],
          },
          lineStart: {
            type: Type.INTEGER,
            nullable: true,
            description:
              "1-based starting line number from the numbered source, or null if file-wide.",
          },
          lineEnd: {
            type: Type.INTEGER,
            nullable: true,
            description:
              "1-based ending line number from the numbered source, or null if single-line or file-wide.",
          },
          title: {
            type: Type.STRING,
            description: "Short, specific title of the finding.",
          },
          description: {
            type: Type.STRING,
            description:
              "Clear explanation of the bug, security risk, or improvement opportunity.",
          },
          suggestedFix: {
            type: Type.STRING,
            description: "Concrete fix or improved code snippet.",
          },
        },
        required: [
          "category",
          "severity",
          "lineStart",
          "lineEnd",
          "title",
          "description",
          "suggestedFix",
        ],
      },
    },
  },
  required: ["score", "summary", "findings"],
};

const VALID_CATEGORIES = new Set<FindingCategory>(["bug", "security", "improvement"]);
const VALID_SEVERITIES = new Set<FindingSeverity>([
  "critical",
  "high",
  "medium",
  "low",
  "info",
]);

function normalizeFinding(raw: Record<string, unknown>, totalLines: number): ReviewFinding {
  const category = VALID_CATEGORIES.has(raw.category as FindingCategory)
    ? (raw.category as FindingCategory)
    : "improvement";
  const severity = VALID_SEVERITIES.has(raw.severity as FindingSeverity)
    ? (raw.severity as FindingSeverity)
    : "medium";

  const lineStart =
    typeof raw.lineStart === "number" && Number.isFinite(raw.lineStart)
      ? Math.max(1, Math.min(totalLines, Math.round(raw.lineStart)))
      : null;
  let lineEnd =
    typeof raw.lineEnd === "number" && Number.isFinite(raw.lineEnd)
      ? Math.max(1, Math.min(totalLines, Math.round(raw.lineEnd)))
      : lineStart;

  if (lineStart !== null && lineEnd !== null && lineEnd < lineStart) {
    lineEnd = lineStart;
  }
  if (lineStart === null) {
    lineEnd = null;
  }

  return {
    category,
    severity,
    lineStart,
    lineEnd,
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title.trim()
        : "Code finding",
    description:
      typeof raw.description === "string" && raw.description.trim()
        ? raw.description.trim()
        : "Review finding detected.",
    suggestedFix:
      typeof raw.suggestedFix === "string" && raw.suggestedFix.trim()
        ? raw.suggestedFix.trim()
        : "Refactor this section for better safety and clarity.",
  };
}

export async function POST(request: NextRequest) {
  try {
    const validation = await validateFileAnalysisRequest(request);
    if (!validation.ok) {
      return validation.response;
    }

    const { filePath, repoFullName, content } = validation.data;
    const ai = createGeminiClient();
    const model = resolveGeminiModel();
    const totalLines = content.split("\n").length;
    const numberedSource = addLineNumbers(content);

    const response = await ai.models.generateContent({
      model,
      config: {
        systemInstruction:
          "You are CodeSage, a senior software engineer and security reviewer. " +
          "Analyze the provided line-numbered source file for real bugs, security vulnerabilities, and practical code improvements. " +
          "Reference exact 1-based line numbers from the `line | code` prefix. Be concise, accurate, and beginner-friendly. " +
          "Never invent issues that are not present in the code. Score from 1 to 10 (10 = production-ready, clean, secure).",
        responseMimeType: "application/json",
        responseSchema: reviewResponseSchema,
        temperature: 0.2,
      },
      contents: `Repository: ${repoFullName}\nFile: ${filePath}\nTotal lines: ${totalLines}\n\n\`\`\`\n${numberedSource}\n\`\`\``,
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response returned from Gemini.");
    }

    const parsed = JSON.parse(text) as {
      score?: unknown;
      summary?: unknown;
      findings?: unknown;
    };

    const rawScore =
      typeof parsed.score === "number" && Number.isFinite(parsed.score) ? parsed.score : 7;
    const score = Math.round(Math.max(1, Math.min(10, rawScore)) * 10) / 10;

    const summary =
      typeof parsed.summary === "string" && parsed.summary.trim()
        ? parsed.summary.trim()
        : "Review complete.";

    const findings: ReviewFinding[] = Array.isArray(parsed.findings)
      ? parsed.findings
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item && typeof item === "object")
          )
          .map((item) => normalizeFinding(item, totalLines))
      : [];

    const result: CodeReviewResult = {
      score,
      summary,
      findings,
      model,
    };

    return NextResponse.json(result);
  } catch (error) {
    const mapped = mapGeminiError(error);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
