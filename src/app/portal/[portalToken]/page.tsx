import { notFound } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  FileText,
  FolderKanban,
  MessageSquare,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { getClientPortalByToken } from "@/lib/dal";
import {
  MILESTONE_STATUS_META,
  PROJECT_STATUS_META,
} from "@/lib/validations/project";
import { INVOICE_STATUS_META } from "@/lib/validations/invoice";
import { formatBytes, formatCurrency, formatUtcDate } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { PortalMessageBox } from "@/components/portal/portal-message-box";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ portalToken: string }>;
}) {
  const { portalToken } = await params;
  const portal = await getClientPortalByToken(portalToken);
  if (!portal) {
    return {
      title: "Portal Not Found",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${portal.workspace.name} — Client Portal`,
    robots: { index: false, follow: false },
  };
}

export default async function ClientPortalPage({
  params,
}: {
  params: Promise<{ portalToken: string }>;
}) {
  const { portalToken } = await params;
  const portal = await getClientPortalByToken(portalToken);

  if (!portal) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Branded Workspace Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            {portal.workspace.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={portal.workspace.logoUrl}
                alt={portal.workspace.name}
                className="h-9 w-9 rounded-lg object-cover"
              />
            ) : (
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white"
                style={{ backgroundColor: portal.workspace.brandColor }}
              >
                {portal.workspace.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {portal.workspace.name}
              </p>
              <p className="text-xs text-muted-foreground">Client Portal</p>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Private link for {portal.name}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-10">
        {/* Welcome banner */}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Welcome, {portal.name}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {portal.company ? `${portal.company} · ` : ""}
            Track live project status, milestones, deliverables, and updates
            from {portal.workspace.name}.
          </p>
        </div>

        {portal.projects.length === 0 ? (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <FolderKanban className="h-6 w-6" />
              </div>
              <CardTitle className="text-base">No active projects yet</CardTitle>
              <CardDescription className="mx-auto max-w-md">
                {portal.workspace.name} hasn&apos;t shared any active projects
                in your portal yet. Check back soon!
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="space-y-8">
            {portal.projects.map((project) => {
              const statusMeta = PROJECT_STATUS_META[project.status];
              const totalMilestones = project.milestones.length;
              const completedMilestones = project.milestones.filter(
                (m) => m.status === "done"
              ).length;
              const progressPct =
                totalMilestones > 0
                  ? Math.round((completedMilestones / totalMilestones) * 100)
                  : 0;

              return (
                <Card key={project.id} className="overflow-hidden">
                  <CardHeader className="bg-white">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <CardTitle className="text-xl">{project.name}</CardTitle>
                        {project.description && (
                          <CardDescription className="max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                            {project.description}
                          </CardDescription>
                        )}
                      </div>
                      <Badge variant={statusMeta.badgeVariant}>
                        {statusMeta.label}
                      </Badge>
                    </div>

                    {totalMilestones > 0 && (
                      <div className="pt-4">
                        <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                          <span>Milestone progress</span>
                          <span className="font-medium text-slate-700">
                            {completedMilestones} of {totalMilestones} complete (
                            {progressPct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${progressPct}%`,
                              backgroundColor: portal.workspace.brandColor,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </CardHeader>

                  <Separator />

                  <CardContent className="grid gap-8 pt-6 lg:grid-cols-2">
                    {/* Left column: Milestones + Files */}
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Milestones
                        </h3>
                        {project.milestones.length === 0 ? (
                          <p className="mt-2 text-sm text-muted-foreground">
                            No milestones listed yet.
                          </p>
                        ) : (
                          <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                            {project.milestones.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-start justify-between gap-3 px-3.5 py-2.5"
                              >
                                <div className="flex items-start gap-2.5">
                                  <span className="mt-0.5 shrink-0">
                                    {m.status === "done" ? (
                                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                    ) : m.status === "in_progress" ? (
                                      <Clock className="h-4 w-4 text-amber-600" />
                                    ) : (
                                      <Circle className="h-4 w-4 text-slate-300" />
                                    )}
                                  </span>
                                  <div>
                                    <p
                                      className={`text-sm font-medium ${
                                        m.status === "done"
                                          ? "text-muted-foreground line-through"
                                          : "text-slate-900"
                                      }`}
                                    >
                                      {m.title}
                                    </p>
                                    {m.dueDate && (
                                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                                        <Calendar className="h-3 w-3" />
                                        Due {formatUtcDate(m.dueDate)}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <Badge
                                  variant={
                                    MILESTONE_STATUS_META[m.status].badgeVariant
                                  }
                                  className="shrink-0"
                                >
                                  {MILESTONE_STATUS_META[m.status].label}
                                </Badge>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <FileText className="h-4 w-4 text-slate-500" />
                          Deliverables &amp; Files
                        </h3>
                        {project.assets.length === 0 ? (
                          <p className="mt-2 text-sm text-muted-foreground">
                            No files have been shared for this project yet.
                          </p>
                        ) : (
                          <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                            {project.assets.map((asset) => (
                              <li
                                key={asset.id}
                                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-slate-900">
                                    {asset.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {formatBytes(asset.size)} ·{" "}
                                    {new Date(
                                      asset.createdAt
                                    ).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                    })}
                                  </p>
                                </div>
                                <Button variant="outline" size="sm" asChild>
                                  <a
                                    href={`/api/assets/${asset.id}/download?token=${encodeURIComponent(
                                      portal.portalToken
                                    )}`}
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    Download
                                  </a>
                                </Button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* Right column: Messages */}
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <MessageSquare className="h-4 w-4 text-slate-500" />
                        Messages
                      </h3>
                      <PortalMessageBox
                        portalToken={portal.portalToken}
                        projectId={project.id}
                        workspaceName={portal.workspace.name}
                        brandColor={portal.workspace.brandColor}
                        messages={project.messages}
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Invoices section (only shown when sent/paid invoices exist) */}
        {portal.invoices.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-slate-500" />
                <CardTitle className="text-base">Invoices</CardTitle>
              </div>
              <CardDescription>
                Current and past statements from {portal.workspace.name}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {portal.invoices.map((inv) => {
                  const meta = INVOICE_STATUS_META[inv.status];
                  return (
                    <li
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium text-slate-900">
                          {inv.number}
                        </p>
                        {inv.dueDate && (
                          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Due {formatUtcDate(inv.dueDate)}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-slate-900">
                          {formatCurrency(inv.amountCents, inv.currency)}
                        </span>
                        <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-muted-foreground">
        Powered by <span className="font-medium text-slate-700">Harbor</span>{" "}
        · Portal for {portal.workspace.name}
      </footer>
    </div>
  );
}
