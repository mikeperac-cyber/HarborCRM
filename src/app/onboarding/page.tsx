import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/dal";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WorkspaceOnboardingForm } from "@/components/onboarding/workspace-onboarding-form";

export const metadata = {
  title: "Create your workspace",
};

export default async function OnboardingPage() {
  const user = await requireAuth();

  if (user.workspaceId) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="mb-8 flex items-center gap-2.5 font-semibold text-slate-900">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
          H
        </span>
        <span className="text-lg tracking-tight">Harbor</span>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Create your workspace</CardTitle>
          <CardDescription>
            Set up your freelancer or agency workspace. You can update these
            details anytime in Settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WorkspaceOnboardingForm />
        </CardContent>
      </Card>
    </div>
  );
}
