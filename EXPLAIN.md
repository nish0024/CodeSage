# CodeSage — Code Walkthrough & Viva Guide

This guide explains how **CodeSage** works under the hood in plain English, traces how data flows through the app, and prepares you for common viva / interview questions.

---

## 1. High-Level Architecture

CodeSage has **no database** and keeps **all secrets on the server**.

```text
Browser (Client Components)
  │
  ├─► GET  /api/auth/*                      (Auth.js GitHub OAuth login/logout)
  ├─► GET  /api/repos                       (Server calls GitHub via Octokit)
  ├─► GET  /api/repos/[owner]/[repo]/contents (Server fetches folder/file from GitHub)
  ├─► POST /api/review                      (Server sends numbered code to Gemini JSON mode)
  └─► POST /api/docs                        (Server asks Gemini for Markdown docs)
```

Notice the security rule: the browser **never** talks directly to Gemini and **never** sees `GEMINI_API_KEY` or the user's GitHub OAuth `accessToken`. Those live strictly in Next.js server code (`src/auth.ts` and `src/app/api/*`).

---

## 2. Folder & File Guide

### Auth & Session
- [`src/auth.ts`](src/auth.ts): Configures Auth.js v5 (`NextAuth`) with the `GitHub` provider.
  - Uses default scopes (`read:user user:email`), which restricts access to **public repositories only**.
  - Uses `session: { strategy: "jwt" }`, meaning sessions live in an encrypted HTTP-only cookie instead of a database.
  - The `jwt` callback saves GitHub's `account.access_token` and `profile.login` into the encrypted JWT.
  - The `session` callback attaches them so **server** code (`await auth()`) can read `session.accessToken`.
- [`src/types/next-auth.d.ts`](src/types/next-auth.d.ts): Extends TypeScript's `Session` and `JWT` types so `session.accessToken` and `session.user.login` type-check cleanly.
- [`src/app/api/auth/[...nextauth]/route.ts`](src/app/api/auth/[...nextauth]/route.ts): Exposes Auth.js `GET` and `POST` endpoints (`/api/auth/signin`, `/api/auth/callback/github`, etc.).
- [`src/app/actions.ts`](src/app/actions.ts): Server Actions (`signInWithGitHub`, `signOutUser`) used by `<form action={...}>` buttons in the UI.

### Configuration & Server Helpers
- [`src/lib/config.ts`](src/lib/config.ts): Reads `GEMINI_MODEL` (default `gemini-3.8-flash`) and `MAX_FILE_SIZE_BYTES` (default `100000`), and detects binary files by extension or null bytes (`\u0000`).
- [`src/lib/github.ts`](src/lib/github.ts):
  - `getOctokitForSession()` reads `await auth()` on the server and initializes `new Octokit({ auth: session.accessToken })`.
  - `mapGitHubError()` converts GitHub `401`, `403`, `404`, and `429` errors into clear messages.
  - `isValidRepoSegment()` validates `owner` and `repo` URL params against a safe character regex.
- [`src/lib/gemini.ts`](src/lib/gemini.ts):
  - `createGeminiClient()` initializes `new GoogleGenAI({ apiKey })` using `process.env.GEMINI_API_KEY`.
  - `addLineNumbers()` prepends `1 | ...` to every line so Gemini reports accurate line numbers.
  - `mapGeminiError()` handles `429` free-tier rate limits, invalid API keys (`401`/`403`), and `503` overload errors cleanly.
- [`src/lib/request-validation.ts`](src/lib/request-validation.ts): Shared validation helper used by both `/api/review` and `/api/docs`. It checks user authentication, verifies non-empty text content, blocks binary files, and enforces `MAX_FILE_SIZE_BYTES` (`413 Payload Too Large`).

### Backend API Route Handlers
- [`src/app/api/repos/route.ts`](src/app/api/repos/route.ts): Calls `octokit.rest.repos.listForAuthenticatedUser({ visibility: "public", sort: "updated", per_page: 100 })` and returns a clean list of public repos.
- [`src/app/api/repos/[owner]/[repo]/contents/route.ts`](src/app/api/repos/[owner]/[repo]/contents/route.ts): Calls `octokit.rest.repos.getContent(...)`.
  - If GitHub returns an array, it sorts folders before files and returns `{ kind: "dir", items }`.
  - If GitHub returns a file, it checks the size limit and binary check, decodes the `base64` string with `Buffer.from(rawBase64, "base64").toString("utf-8")`, and returns `{ kind: "file", content, ... }`.
- [`src/app/api/review/route.ts`](src/app/api/review/route.ts): Sends line-numbered code to Gemini with a strict JSON `responseSchema` (`score`, `summary`, `findings[]`) and clamps line numbers and score (`1`–`10`) before returning JSON.
- [`src/app/api/docs/route.ts`](src/app/api/docs/route.ts): Sends the source code to Gemini with technical-writer instructions and returns `{ markdown, model }`.

### Frontend Pages & Components
- [`src/app/page.tsx`](src/app/page.tsx): Server Component. Wraps `AuthenticatedHome` inside `<Suspense>` (required by Next.js 16 `cacheComponents: true` whenever a component reads cookies/session). Importantly, it strips `accessToken` and only passes `{ name, login, image }` to the client `Navbar`.
- [`src/components/Navbar.tsx`](src/components/Navbar.tsx) & [`src/components/LandingHero.tsx`](src/components/LandingHero.tsx): Header navigation and signed-out landing page.
- [`src/components/Workspace.tsx`](src/components/Workspace.tsx): Client Component managing the selected repository, folder breadcrumbs, selected file, highlighted line range, and tabs for `Code Review` and `Documentation`.
- [`src/components/CodeViewer.tsx`](src/components/CodeViewer.tsx): Renders numbered lines in a table, highlights lines clicked from a review finding, and shows clean banners if a file is binary or exceeds the size limit.
- [`src/components/ReviewPanel.tsx`](src/components/ReviewPanel.tsx): Displays the 1–10 quality score, summary, severity badges, clickable line-jump pills, and copyable suggested fixes.
- [`src/components/DocsPanel.tsx`](src/components/DocsPanel.tsx): Renders generated Markdown via `react-markdown` + `remark-gfm`, lets users switch between **Preview** and **Raw**, copy to clipboard, or download `<filename>.docs.md`.

---

## 3. End-to-End Request Flow

1. **Sign In:** User clicks **Sign in with GitHub** → Auth.js redirects to GitHub OAuth → GitHub returns an authorization code → Auth.js exchanges it server-side for an access token and stores it in an encrypted HTTP-only JWT cookie.
2. **Browse:** `Workspace` mounts and calls `GET /api/repos`. Clicking a repo calls `GET /api/repos/{owner}/{repo}/contents`. Clicking a file decodes the base64 file on the server and displays it in `CodeViewer`.
3. **Review:** User clicks **Review** → browser sends `{ filePath, repoFullName, content }` to `POST /api/review` → server checks auth + file size → numbers each line → calls `gemini-3.8-flash` with `responseSchema` → returns structured JSON → `ReviewPanel` renders findings. Clicking `Line 14` highlights and scrolls `CodeViewer` to line 14.
4. **Generate Docs:** User clicks **Generate docs** → browser sends `{ filePath, repoFullName, content }` to `POST /api/docs` → server calls `gemini-3.8-flash` → returns Markdown → `DocsPanel` renders the formatted preview and enables **Copy** and **Download `.md`**.

---

## 4. Likely Viva Questions & Answers

**Q1. Why didn't you use a database for user sessions?**
**A:** CodeSage doesn't store user history or review logs, so a database would add unnecessary complexity and latency. Auth.js's `jwt` strategy encrypts the session (including the GitHub OAuth token) inside a signed HTTP-only cookie using `AUTH_SECRET`, making the app completely stateless and easy to deploy on Vercel.

**Q2. How do you make sure your Gemini API key and GitHub access token are never leaked to the browser?**
**A:**
1. `GEMINI_API_KEY` has no `NEXT_PUBLIC_` prefix and is only read inside server-only Route Handlers (`/api/review`, `/api/docs`).
2. `AUTH_GITHUB_SECRET` and `AUTH_SECRET` are only read in `src/auth.ts` on the server.
3. Even though `session.accessToken` exists on the server for Octokit calls, `src/app/page.tsx` never wraps the app in `<SessionProvider>` and only passes `{ name, login, image }` to client components.

**Q3. Why did you only request default GitHub scopes instead of the `repo` scope?**
**A:** Following the principle of least privilege, Auth.js's default GitHub scopes (`read:user user:email`) allow signing in and reading **public** repositories without asking users for read/write permission to their private code. We also pass `visibility: "public"` to Octokit's `listForAuthenticatedUser`.

**Q4. Why does GitHub's `getContent` API need `Buffer.from(content, "base64").toString("utf-8")`?**
**A:** GitHub's REST Contents API encodes file contents in Base64 inside its JSON response so arbitrary text or special characters can be safely transported in JSON. On the Next.js Node.js server, `Buffer.from(..., "base64").toString("utf-8")` decodes it back into readable source code.

**Q5. How do you ensure Gemini returns valid JSON for the Code Review instead of broken formatting?**
**A:** We use `@google/genai`'s structured output configuration: `responseMimeType: "application/json"` paired with a `responseSchema` defining `score`, `summary`, and `findings[]` (with enums for `category` and `severity`). On top of that, `normalizeFinding()` validates and clamps `score` (`1`–`10`) and line numbers (`1`–`totalLines`) defensively.

**Q6. How do you make sure the line numbers in the AI review match the actual file?**
**A:** Before calling Gemini, `addLineNumbers()` in `src/lib/gemini.ts` prefixes every line of the source file with `1 | `, `2 | `, etc. That way the model reads exact 1-based line numbers directly instead of guessing or miscounting blank lines.

**Q7. Why do you limit file size and how do you handle rate limits (`429`)?**
**A:** Free-tier Gemini requests have tokens-per-minute and requests-per-minute limits, and large files (or minified bundles) waste tokens and can time out serverless functions. Both the GitHub contents route and `validateFileAnalysisRequest()` enforce `MAX_FILE_SIZE_BYTES` (default 100 KB) and reject binary files. In `mapGeminiError()` and `mapGitHubError()`, HTTP `429` (or `RESOURCE_EXHAUSTED`) is caught and converted into a clear user-friendly wait message.

**Q8. Why is `<Suspense>` used around `AuthenticatedHome` in `src/app/page.tsx`?**
**A:** Next.js 16 enables `cacheComponents: true`, which prerenders static parts of a page into a fast shell. Because `await auth()` reads request cookies, Next.js requires it to sit inside a `<Suspense>` boundary so the static shell renders immediately while the authenticated UI streams in at request time.

**Q9. What is the difference between a Server Component, a Client Component, and a Route Handler in this project?**
**A:**
- **Server Components** (`src/app/page.tsx`, `Navbar`, `LandingHero`) run only on the server and don't ship their code to the browser.
- **Client Components** (`Workspace`, `CodeViewer`, `ReviewPanel`, `DocsPanel`, marked with `"use client"`) run in the browser so users can filter repos, click folders, scroll to lines, copy text, and download `.md` files.
- **Route Handlers** (`src/app/api/*/route.ts`) are backend HTTP endpoints (`GET`/`POST`) where we authenticate the user and call external APIs (GitHub and Gemini) securely.
