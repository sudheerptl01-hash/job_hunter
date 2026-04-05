import Link from "next/link";
import { getServerSession } from "next-auth";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authOptions } from "@/lib/auth";

export async function SiteHeader() {
  const session = await getServerSession(authOptions);
  return (
    <header className="sticky top-0 z-40 border-b border-white/40 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-white">
            RL
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide text-foreground">ResumeLift</p>
            <p className="text-xs text-muted-foreground">Get More Interviews</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          {session ? (
            <>
              <Link href="/dashboard" className="transition hover:text-foreground">
                Dashboard
              </Link>
              <Link href="/upload" className="transition hover:text-foreground">
                Analyze
              </Link>
            </>
          ) : null}
          <Link href="/pricing" className="transition hover:text-foreground">
            Pricing
          </Link>
          <Badge variant="accent">Trusted by job seekers</Badge>
        </nav>

        <div className="flex items-center gap-3">
          {session ? (
            <>
              <div className="hidden rounded-full bg-secondary px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground md:block">
                {session.user.tier}
              </div>
              <SignOutButton />
              <Link href="/upload">
                <Button>Analyze My Resume</Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/sign-in" className="hidden md:block">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link href="/sign-up">
                <Button>Analyze My Resume</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
