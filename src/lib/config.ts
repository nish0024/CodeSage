export const DEFAULT_MAX_FILE_SIZE_BYTES = 100_000; // 100 KB
export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

export function getMaxFileSizeBytes(): number {
  const raw = process.env.MAX_FILE_SIZE_BYTES;
  if (!raw) return DEFAULT_MAX_FILE_SIZE_BYTES;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_MAX_FILE_SIZE_BYTES;
  }
  return parsed;
}

export function getGeminiModel(): string {
  const model = process.env.GEMINI_MODEL?.trim();
  return model && model.length > 0 ? model : DEFAULT_GEMINI_MODEL;
}

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".bmp",
  ".tiff",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".7z",
  ".rar",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
  ".mp3",
  ".mp4",
  ".wav",
  ".mov",
  ".avi",
  ".webm",
  ".wasm",
  ".pyc",
  ".class",
  ".jar",
]);

export function hasBinaryExtension(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  const dotIdx = lower.lastIndexOf(".");
  if (dotIdx === -1) return false;
  return BINARY_EXTENSIONS.has(lower.slice(dotIdx));
}

export function isLikelyBinaryContent(content: string): boolean {
  return content.includes("\u0000");
}
