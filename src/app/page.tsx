import { Suspense } from "react";
import { auth } from "@/auth";
import { Navbar, type PublicUser } from "@/components/Navbar";
import { LandingHero } from "@/components/LandingHero";
import { Workspace } from "@/components/Workspace";

async function AuthenticatedHome() {
  const session = await auth();
  const user: PublicUser | null = session?.user
    ? {
        name: session.user.name,
        login: session.user.login,
        image: session.user.image,
      }
    : null;

  if (!user) {
    return (
      <>
        <Navbar user={null} />
        <LandingHero />
      </>
    );
  }

  return (
    <>
      <Navbar user={user} />
      <Workspace />
    </>
  );
}

function HomeFallback() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="h-12 border-b border-border bg-panel" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center p-8">
        <div className="flex items-center gap-2 font-mono text-xs text-muted">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
          Loading CodeSage…
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <Suspense fallback={<HomeFallback />}>
        <AuthenticatedHome />
      </Suspense>
    </div>
  );
}
