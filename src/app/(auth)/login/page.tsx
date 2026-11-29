import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, isGoogleAuthEnabled } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = {
  title: "Sign in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user?.id) {
    redirect(session.user.workspaceId ? "/dashboard" : "/onboarding");
  }

  const params = await searchParams;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2.5 font-semibold text-slate-900"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
          H
        </span>
        <span className="text-lg tracking-tight">Harbor</span>
      </Link>

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Sign in to Harbor</CardTitle>
          <CardDescription>
            We&apos;ll email you a magic link for password-free sign-in, or
            continue with Google.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm
            googleEnabled={isGoogleAuthEnabled}
            error={params.error}
          />
        </CardContent>
      </Card>
    </div>
  );
}
