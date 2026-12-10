import { CheckCircle2, FileCode2, FileText, Lock, ShieldCheck } from "lucide-react";
import { signInWithGitHub } from "@/app/actions";
import { GitHubIcon } from "@/components/icons/GitHubIcon";

export function LandingHero() {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:py-16"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12">
        {/* Left: Clear Explanation & Primary Action */}
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-border bg-panel px-2.5 py-1 font-mono text-[11px] text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            AI Code Review &amp; Docs Assistant
          </div>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Inspect public GitHub repos, catch bugs early, and generate Markdown docs.
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
            CodeSage connects to your GitHub account with read-only public scopes so you can browse source files, get line-by-line AI code reviews scored out of 10, and export clean Markdown documentation.
          </p>

          <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <form action={signInWithGitHub}>
              <button
                type="submit"
                className="inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-md bg-[var(--accent)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                <GitHubIcon className="h-4 w-4" />
                Sign in with GitHub
              </button>
            </form>
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Public repos only (`read:user`, `user:email`) • No database</span>
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6">
            <div>
              <dt className="font-mono text-[11px] text-muted">01 / BROWSE</dt>
              <dd className="mt-1 text-xs font-medium text-foreground">
                Repos &amp; file tree
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-muted">02 / REVIEW</dt>
              <dd className="mt-1 text-xs font-medium text-foreground">
                Bugs, security &amp; fixes
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-muted">03 / DOCS</dt>
              <dd className="mt-1 text-xs font-medium text-foreground">
                Copy &amp; export .md
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Grounded Developer-Tool Preview Mockup */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-lg border border-border bg-panel">
            {/* Window Header */}
            <div className="flex items-center justify-between border-b border-border bg-inset px-3.5 py-2">
              <div className="flex items-center gap-2 font-mono text-[11px] text-secondary">
                <FileCode2 className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                <span>src/auth/session.ts</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-border bg-panel px-2 py-0.5 font-mono text-[10px] text-secondary">
                  Review
                </span>
                <span className="rounded border border-border bg-panel px-2 py-0.5 font-mono text-[10px] text-secondary">
                  Generate docs
                </span>
              </div>
            </div>

            {/* Code Snippet */}
            <div className="border-b border-border bg-canvas px-4 py-3 font-mono text-xs leading-6">
              <div className="flex gap-3">
                <span className="w-4 select-none text-right text-muted">12</span>
                <span>
                  <span className="tok-keyword">export async function</span>{" "}
                  <span className="tok-fn">verifyToken</span>(
                  <span className="tok-plain">token</span>:{" "}
                  <span className="tok-type">string</span>) &#123;
                </span>
              </div>
              <div className="-mx-4 flex gap-3 border-l-2 border-amber-500 bg-amber-500/10 px-4">
                <span className="w-4 select-none text-right text-amber-400">13</span>
                <span>
                  {"  "}
                  <span className="tok-keyword">if</span> (token =={" "}
                  <span className="tok-string">&quot;&quot;</span>){" "}
                  <span className="tok-keyword">return</span>{" "}
                  <span className="tok-keyword">null</span>;
                </span>
              </div>
              <div className="flex gap-3">
                <span className="w-4 select-none text-right text-muted">14</span>
                <span>
                  {"  "}
                  <span className="tok-keyword">return</span>{" "}
                  <span className="tok-fn">decodeJwt</span>(token);
                </span>
              </div>
              <div className="flex gap-3">
                <span className="w-4 select-none text-right text-muted">15</span>
                <span>&#125;</span>
              </div>
            </div>

            {/* Sample Review Card */}
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between rounded-md border border-border bg-inset px-3 py-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  <span className="text-xs font-medium text-foreground">
                    Code Quality Score
                  </span>
                </div>
                <span className="font-mono text-sm font-semibold text-emerald-400">
                  8.5 / 10
                </span>
              </div>

              <div className="rounded-md border border-border border-l-2 border-l-amber-500 bg-inset p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Verify signature instead of decoding only
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-400">
                      HIGH
                    </span>
                    <span className="rounded border border-border bg-panel px-1.5 py-0.5 text-secondary">
                      L14
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-secondary">
                  Decoding a JWT does not validate its cryptographic signature. Use{" "}
                  <code className="rounded bg-panel px-1 font-mono text-[11px] text-foreground">
                    verifyJwt(token, secret)
                  </code>{" "}
                  to prevent forged tokens.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Concise 3-step feature strip */}
      <section aria-label="Workflow steps" className="mt-12 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-panel p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <FileCode2 className="h-4 w-4 text-secondary" aria-hidden="true" />
            Explorer &amp; Syntax Viewer
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-secondary">
            Filter your public repositories, navigate folders via breadcrumbs, and read syntax-highlighted code with line numbers.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-panel p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <CheckCircle2 className="h-4 w-4 text-secondary" aria-hidden="true" />
            Structured AI Review
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-secondary">
            Spot bugs, security risks, and code smells with severity cards, clickable line jumps, suggested fixes, and a 1–10 score.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-panel p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <FileText className="h-4 w-4 text-secondary" aria-hidden="true" />
            Ready-to-Commit Docs
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-secondary">
            Generate clean Markdown documentation for any file, inspect the rendered preview or raw source, and copy or download `.md`.
          </p>
        </div>
      </section>
    </main>
  );
}
