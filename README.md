# CodeSage

An AI-powered code review and documentation assistant built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Auth.js v5** (GitHub OAuth), **Octokit**, and the **Google Gemini API**.

Sign in with your GitHub account, browse your **public** repositories, inspect source files with line numbers, run an AI code review (bugs, security issues, improvements, line numbers, suggested fixes, and a 1–10 score), and generate downloadable Markdown documentation.

---

## Features

1. **GitHub OAuth (Public Repos Only)**
   - Uses Auth.js v5 (`next-auth@beta`) with the default GitHub OAuth scopes (`read:user user:email`).
   - Stateless JWT session stored in an encrypted HTTP-only cookie — **no database required**.
2. **Repository & File Explorer**
   - Lists your public repositories (`visibility: "public"`) with search/filtering, stars, and language badges.
   - Interactive folder browser with breadcrumbs and a line-numbered code viewer.
3. **AI Code Review (`Review` button)**
   - Identifies **bugs**, **security issues**, and **improvements** with severity badges (`critical`, `high`, `medium`, `low`, `info`), clickable line numbers that jump to the exact lines in the code viewer, suggested fixes with one-click copy, and an overall **score out of 10**.
4. **AI Documentation Generator (`Generate docs` button)**
   - Generates structured GitHub-flavored Markdown documentation for the selected file.
   - Includes **Preview / Raw** toggle, **Copy**, and **Download `.md`** buttons.
5. **Safety & Reliability**
   - **Server-side only secrets:** `GEMINI_API_KEY`, `AUTH_SECRET`, `AUTH_GITHUB_SECRET`, and the user's GitHub OAuth `accessToken` never leave the server.
   - **File size limit & binary protection:** Configurable via `MAX_FILE_SIZE_BYTES` (default `100000` bytes / ~100 KB). Binary files and oversized files are blocked before reaching Gemini.
   - **Rate-limit handling:** HTTP `429` responses from Gemini or GitHub return clear, actionable messages.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4
- **Authentication:** Auth.js v5 (`next-auth@beta`) with GitHub provider
- **GitHub API:** `@octokit/rest`
- **AI SDK:** `@google/genai` (server-side only)
- **UI & Markdown:** `lucide-react`, `react-markdown`, `remark-gfm`

---

## Design Decisions

| Decision | Choice Made | Why |
| --- | --- | --- |
| **Session storage** | Stateless JWT (`strategy: "jwt"`) | Keeps the GitHub `accessToken` encrypted inside an HTTP-only cookie with zero database setup. |
| **GitHub scopes** | Auth.js defaults (`read:user user:email`) + `visibility: "public"` | Limits access strictly to public repositories, matching least-privilege and beginner safety. |
| **Gemini model** | `GEMINI_MODEL=gemini-3.8-flash` | Configured via env var and currently available on the Gemini API free tier with 1M context and structured JSON output support. |
| **Structured review output** | Gemini `responseSchema` + `responseMimeType: "application/json"` | Guarantees consistent `score`, `summary`, and typed `findings` instead of fragile regex parsing of free-form text. |
| **Line-number accuracy** | Prepend `1 \| ...` line numbers server-side before sending to Gemini | Ensures the model references real line numbers that match the UI code viewer. |
| **File size cap** | `MAX_FILE_SIZE_BYTES=100000` (~100 KB) | Prevents oversized requests, protects free-tier token quotas, and keeps latency fast on Vercel serverless functions. |
| **Fonts & build config** | System/developer font stack + `turbopackPluginRuntimeStrategy: "workerThreads"` | Avoids external Google Fonts network fetches at build time so `next build` is fast and works offline/in restricted environments. |
| **Cache Components + Auth** | `<Suspense>` boundary around `AuthenticatedHome` in `src/app/page.tsx` | Next.js 16 `cacheComponents: true` requires dynamic cookie/session reads to live inside `<Suspense>` so the outer shell prerenders cleanly. |

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```env
AUTH_SECRET=
AUTH_GITHUB_ID=
AUTH_GITHUB_SECRET=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
MAX_FILE_SIZE_BYTES=100000
```

- `AUTH_SECRET`: Random secret used by Auth.js to sign/encrypt JWT cookies (`openssl rand -base64 32` or `npx auth secret`).
- `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`: From your GitHub OAuth App.
- `GEMINI_API_KEY`: From Google AI Studio.
- `GEMINI_MODEL`: Gemini model identifier (defaults to `gemini-3.8-flash` if unset).
- `MAX_FILE_SIZE_BYTES`: Maximum file size in bytes (defaults to `100000`).

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in .env.local with your GitHub OAuth & Gemini credentials
npm run dev
```

Open `http://localhost:3000`.

To verify production build and linting locally:

```bash
npm run build
npm run lint
```

---

## Deploying to Vercel (Click-by-Click)

1. Push this repository to a GitHub repository.
2. Go to [Vercel](https://vercel.com), click **Add New… → Project**, and import your `CodeSage` repository.
3. In **Environment Variables**, add `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL` (`gemini-3.8-flash`), and `MAX_FILE_SIZE_BYTES` (`100000`).
4. Click **Deploy**.
5. Once Vercel gives you your live URL (for example `https://codesage-abc.vercel.app`), update your GitHub OAuth App's **Homepage URL** and **Authorization callback URL** (`https://YOUR-VERCEL-URL/api/auth/callback/github`) — or create a dedicated production GitHub OAuth App for Vercel.

---

## License

This project is licensed under the [MIT License](./LICENSE).
