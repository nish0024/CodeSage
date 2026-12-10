import { NextRequest, NextResponse } from "next/server";
import {
  createGeminiClient,
  mapGeminiError,
  resolveGeminiModel,
} from "@/lib/gemini";
import { validateFileAnalysisRequest } from "@/lib/request-validation";
import type { DocsResult } from "@/types/codesage";

export async function POST(request: NextRequest) {
  try {
    const validation = await validateFileAnalysisRequest(request);
    if (!validation.ok) {
      return validation.response;
    }

    const { filePath, repoFullName, content } = validation.data;
    const ai = createGeminiClient();
    const model = resolveGeminiModel();

    const response = await ai.models.generateContent({
      model,
      config: {
        systemInstruction:
          "You are CodeSage, an expert technical writer. Generate clear, well-structured GitHub-flavored Markdown documentation for the provided source file. " +
          "Include: 1) A top-level heading with the file path, 2) Overview & Purpose, 3) Key Functions / Classes / Components / Exports (with parameters, return values, and behavior), " +
          "4) Usage Example (when applicable), and 5) Dependencies & Important Notes. Output valid Markdown only—do not wrap the entire document in a markdown code fence.",
        temperature: 0.3,
      },
      contents: `Repository: ${repoFullName}\nFile: ${filePath}\n\n\`\`\`\n${content}\n\`\`\``,
    });

    const markdown = response.text?.trim();
    if (!markdown) {
      throw new Error("Empty documentation returned from Gemini.");
    }

    const result: DocsResult = {
      markdown,
      model,
    };

    return NextResponse.json(result);
  } catch (error) {
    const mapped = mapGeminiError(error);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
