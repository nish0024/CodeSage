export type TokenType =
  | "plain"
  | "comment"
  | "keyword"
  | "string"
  | "number"
  | "type"
  | "fn"
  | "tag"
  | "punct";

export interface SyntaxToken {
  type: TokenType;
  text: string;
}

type LangFamily = "c-like" | "hash" | "markup" | "json" | "markdown" | "sql" | "plain";

const KEYWORDS = new Set([
  // JS / TS / Java / C# / Go / Rust / C++
  "import", "export", "from", "default", "as", "const", "let", "var", "function",
  "async", "await", "return", "if", "else", "for", "while", "do", "switch", "case",
  "break", "continue", "try", "catch", "finally", "throw", "new", "class", "interface",
  "type", "enum", "extends", "implements", "typeof", "keyof", "instanceof", "in", "of",
  "void", "null", "undefined", "true", "false", "this", "super", "static", "public",
  "private", "protected", "readonly", "abstract", "override", "package", "func",
  "defer", "go", "chan", "select", "struct", "fn", "pub", "mut", "impl", "match",
  "use", "mod", "where", "crate", "self", "Self",
  // Python / Ruby / Shell
  "def", "elif", "lambda", "with", "yield", "pass", "raise", "except", "None",
  "True", "False", "and", "or", "not", "is", "global", "nonlocal", "assert",
  "del", "then", "fi", "esac", "done", "end", "do", "local",
  // SQL
  "SELECT", "FROM", "WHERE", "INSERT", "INTO", "VALUES", "UPDATE", "SET", "DELETE",
  "CREATE", "TABLE", "ALTER", "DROP", "JOIN", "LEFT", "RIGHT", "INNER", "ON",
  "GROUP", "BY", "ORDER", "LIMIT", "AS", "AND", "OR", "NOT", "NULL", "select",
  "from", "where", "insert", "into", "values", "update", "set", "delete", "create",
  "table", "join", "on", "group", "by", "order", "limit",
]);

export function detectLanguageLabel(filePath: string): string {
  const idx = filePath.lastIndexOf(".");
  if (idx === -1) return "text";
  const ext = filePath.slice(idx + 1).toLowerCase();
  const labels: Record<string, string> = {
    ts: "TypeScript",
    tsx: "TSX",
    js: "JavaScript",
    jsx: "JSX",
    mjs: "JavaScript",
    cjs: "JavaScript",
    py: "Python",
    go: "Go",
    rs: "Rust",
    java: "Java",
    c: "C",
    cpp: "C++",
    h: "C/C++",
    cs: "C#",
    rb: "Ruby",
    php: "PHP",
    json: "JSON",
    md: "Markdown",
    mdx: "MDX",
    css: "CSS",
    scss: "SCSS",
    html: "HTML",
    xml: "XML",
    svg: "SVG",
    yml: "YAML",
    yaml: "YAML",
    sh: "Shell",
    bash: "Bash",
    zsh: "Zsh",
    sql: "SQL",
    toml: "TOML",
  };
  return labels[ext] ?? ext.toUpperCase();
}

function getLangFamily(filePath: string): LangFamily {
  const idx = filePath.lastIndexOf(".");
  const ext = idx === -1 ? "" : filePath.slice(idx + 1).toLowerCase();
  if (["json", "jsonc"].includes(ext)) return "json";
  if (["md", "mdx"].includes(ext)) return "markdown";
  if (["html", "xml", "svg"].includes(ext)) return "markup";
  if (["py", "sh", "bash", "zsh", "yml", "yaml", "toml", "rb", "dockerfile"].includes(ext)) {
    return "hash";
  }
  if (ext === "sql") return "sql";
  if (
    [
      "ts", "tsx", "js", "jsx", "mjs", "cjs", "go", "rs", "java",
      "c", "cpp", "h", "hpp", "cs", "php", "css", "scss", "swift", "kt",
    ].includes(ext)
  ) {
    return "c-like";
  }
  return "c-like";
}

function pushToken(tokens: SyntaxToken[], type: TokenType, text: string) {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === type) {
    last.text += text;
  } else {
    tokens.push({ type, text });
  }
}

function readQuoted(line: string, start: number, quote: string): number {
  let i = start + 1;
  while (i < line.length) {
    if (line[i] === "\\") {
      i += 2;
      continue;
    }
    if (line[i] === quote) {
      return i + 1;
    }
    i++;
  }
  return line.length;
}

/**
 * Lightweight, zero-dependency syntax tokenizer for source code lines.
 * Preserves multi-line block comment state across lines.
 */
export function tokenizeCodeLines(content: string, filePath: string): SyntaxToken[][] {
  const family = getLangFamily(filePath);
  const lines = content.split("\n");
  let inBlockComment = false;

  return lines.map((line) => {
    const tokens: SyntaxToken[] = [];
    if (line.length === 0) return tokens;

    if (family === "markdown") {
      if (/^\s{0,3}#{1,6}\s/.test(line)) {
        pushToken(tokens, "keyword", line);
        return tokens;
      }
      if (/^\s*```/.test(line)) {
        pushToken(tokens, "comment", line);
        return tokens;
      }
    }

    let i = 0;
    while (i < line.length) {
      if (inBlockComment) {
        const endToken = family === "markup" ? "-->" : "*/";
        const closeIdx = line.indexOf(endToken, i);
        if (closeIdx === -1) {
          pushToken(tokens, "comment", line.slice(i));
          i = line.length;
        } else {
          const endPos = closeIdx + endToken.length;
          pushToken(tokens, "comment", line.slice(i, endPos));
          inBlockComment = false;
          i = endPos;
        }
        continue;
      }

      const ch = line[i];
      const next = line[i + 1];

      // Block comments
      if (family !== "markup" && ch === "/" && next === "*") {
        const closeIdx = line.indexOf("*/", i + 2);
        if (closeIdx === -1) {
          pushToken(tokens, "comment", line.slice(i));
          inBlockComment = true;
          break;
        }
        pushToken(tokens, "comment", line.slice(i, closeIdx + 2));
        i = closeIdx + 2;
        continue;
      }

      if (family === "markup" && line.startsWith("<!--", i)) {
        const closeIdx = line.indexOf("-->", i + 4);
        if (closeIdx === -1) {
          pushToken(tokens, "comment", line.slice(i));
          inBlockComment = true;
          break;
        }
        pushToken(tokens, "comment", line.slice(i, closeIdx + 3));
        i = closeIdx + 3;
        continue;
      }

      // Single-line comments
      if (
        (family === "c-like" && ch === "/" && next === "/") ||
        (family === "hash" && ch === "#") ||
        (family === "sql" && ch === "-" && next === "-")
      ) {
        pushToken(tokens, "comment", line.slice(i));
        break;
      }

      // Strings and template literals
      if (ch === '"' || ch === "'" || ch === "`") {
        const end = readQuoted(line, i, ch);
        const raw = line.slice(i, end);
        if (family === "json" && ch === '"') {
          const rest = line.slice(end).trimStart();
          pushToken(tokens, rest.startsWith(":") ? "tag" : "string", raw);
        } else {
          pushToken(tokens, "string", raw);
        }
        i = end;
        continue;
      }

      // JSX / HTML tags
      if ((family === "c-like" || family === "markup") && ch === "<") {
        const tagMatch = line.slice(i).match(/^<\/?[A-Za-z][A-Za-z0-9._-]*/);
        if (tagMatch) {
          const prefixLen = tagMatch[0].startsWith("</") ? 2 : 1;
          pushToken(tokens, "punct", tagMatch[0].slice(0, prefixLen));
          pushToken(tokens, "tag", tagMatch[0].slice(prefixLen));
          i += tagMatch[0].length;
          continue;
        }
      }

      // Numbers
      if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_$]/.test(line[i - 1]))) {
        const numMatch = line.slice(i).match(/^(?:0x[0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]+)?)/);
        if (numMatch) {
          pushToken(tokens, "number", numMatch[0]);
          i += numMatch[0].length;
          continue;
        }
      }

      // Identifiers, keywords, types, and function calls
      if (/[A-Za-z_$]/.test(ch)) {
        const idMatch = line.slice(i).match(/^[A-Za-z_$][A-Za-z0-9_$]*/);
        if (idMatch) {
          const word = idMatch[0];
          const after = line.slice(i + word.length).trimStart();
          if (KEYWORDS.has(word)) {
            pushToken(tokens, "keyword", word);
          } else if (after.startsWith("(")) {
            pushToken(tokens, "fn", word);
          } else if (/^[A-Z][A-Za-z0-9]*$/.test(word) && word.length > 1) {
            pushToken(tokens, "type", word);
          } else {
            pushToken(tokens, "plain", word);
          }
          i += word.length;
          continue;
        }
      }

      // Punctuation / operators
      if (/[{}()[\].,:;?+\-*/%=<>!&|^~@]/.test(ch)) {
        pushToken(tokens, "punct", ch);
        i++;
        continue;
      }

      // Whitespace or other characters
      const wsMatch = line.slice(i).match(/^\s+/);
      if (wsMatch) {
        pushToken(tokens, "plain", wsMatch[0]);
        i += wsMatch[0].length;
      } else {
        pushToken(tokens, "plain", ch);
        i++;
      }
    }

    return tokens;
  });
}
