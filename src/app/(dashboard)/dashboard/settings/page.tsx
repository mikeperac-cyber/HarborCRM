import { requireWorkspace } from "@/lib/dal";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WorkspaceSettingsForm } from "@/components/dashboard/workspace-settings-form";

export const metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const { workspace } = await requireWorkspace();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your studio branding shown to clients.
        </p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="text-base">Workspace details</CardTitle>
          <CardDescription>
            Your workspace name appears at the top of every client portal and in
            transactional emails.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WorkspaceSettingsForm
            defaultName={workspace.name}
            slug={workspace.slug}
            defaultBrandColor={workspace.brandColor}
            defaultLogoUrl={workspace.logoUrl}
          />
        </CardContent>
      </Card>
    </div>
  );
}
