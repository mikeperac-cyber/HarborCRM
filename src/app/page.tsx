import Link from "next/link";
import { ArrowRight, CheckCircle2, FolderKanban, Lock, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const session = await auth();
  const isSignedIn = Boolean(session?.user?.id);
  const destination = session?.user?.workspaceId ? "/dashboard" : "/onboarding";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-slate-200/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
              H
            </span>
            <span className="text-base tracking-tight">Harbor</span>
          </Link>
          <div className="flex items-center gap-3">
            {isSignedIn ? (
              <Button asChild>
                <Link href={destination}>
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link href="/login">
                    Get started free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-6 py-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-slate-700">
            <Sparkles className="h-3.5 w-3.5" />
            Built for freelancers &amp; boutique agencies
          </div>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            A calm, branded portal for every client you work with.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Share live project status, milestones, deliverables, and updates in
            one passwordless link. No client accounts, no scattered email threads.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href={isSignedIn ? destination : "/login"}>
                {isSignedIn ? "Go to your workspace" : "Create your workspace"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-20 grid gap-6 text-left sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6">
              <Lock className="h-5 w-5 text-slate-900" />
              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                Passwordless client access
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Every client gets an unguessable magic link you can revoke or
                regenerate in one click.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6">
              <FolderKanban className="h-5 w-5 text-slate-900" />
              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                Projects, milestones &amp; files
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Keep deliverables, status updates, and client feedback organized
                under your studio brand.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6">
              <CheckCircle2 className="h-5 w-5 text-slate-900" />
              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                Free for up to 3 clients
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Start free with 3 active clients. Upgrade to Pro ($19/mo) for
                unlimited clients anytime.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
