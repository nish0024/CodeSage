import Image from "next/image";
import { LogOut, Terminal } from "lucide-react";
import { signInWithGitHub, signOutUser } from "@/app/actions";
import { GitHubIcon } from "@/components/icons/GitHubIcon";
import { ThemeToggle } from "@/components/ThemeToggle";

export interface PublicUser {
  name?: string | null;
  login?: string | null;
  image?: string | null;
}

interface NavbarProps {
  user: PublicUser | null;
}

export function Navbar({ user }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 h-12 border-b border-border bg-panel">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-border-strong bg-elevated text-foreground">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            CodeSage
          </span>
          <span className="hidden rounded border border-border bg-inset px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline-block">
            public-repos
          </span>
        </div>

        <nav aria-label="Account and display controls" className="flex items-center gap-2">
          <ThemeToggle />

          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-md border border-border bg-inset py-1 pr-2.5 pl-1.5">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name ? `${user.name}'s avatar` : "GitHub avatar"}
                    width={20}
                    height={20}
                    className="h-5 w-5 rounded-sm"
                  />
                ) : (
                  <div className="flex h-5 w-5 items-center justify-center rounded-sm bg-elevated font-mono text-[10px] font-semibold text-foreground">
                    {(user.login || user.name || "U").slice(0, 1).toUpperCase()}
                  </div>
                )}
                <span className="font-mono text-xs text-secondary">
                  {user.login ? `@${user.login}` : user.name || "user"}
                </span>
              </div>
              <form action={signOutUser}>
                <button
                  type="submit"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-panel px-2.5 text-xs font-medium text-secondary transition-colors hover:border-border-strong hover:bg-hover hover:text-foreground"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </form>
            </>
          ) : (
            <form action={signInWithGitHub}>
              <button
                type="submit"
                className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                Sign in with GitHub
              </button>
            </form>
          )}
        </nav>
      </div>
    </header>
  );
}
