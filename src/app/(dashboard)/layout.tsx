import { requireWorkspace } from "@/lib/dal";
import { signOut } from "@/lib/auth";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, workspace } = await requireWorkspace();

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 md:flex-row">
      <SidebarNav
        workspaceName={workspace.name}
        workspaceSlug={workspace.slug}
        brandColor={workspace.brandColor}
        logoUrl={workspace.logoUrl}
        plan={workspace.plan}
        userEmail={user.email}
        signOutAction={handleSignOut}
      />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
