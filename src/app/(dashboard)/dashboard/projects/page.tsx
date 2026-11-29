import Link from "next/link";
import {
  FolderKanban,
  FileText,
  MessageSquare,
  CheckSquare,
  ArrowRight,
  Users,
} from "lucide-react";
import type { ProjectStatus } from "@prisma/client";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_META,
} from "@/lib/validations/project";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ProjectFormDialog,
  ProjectStatusSelect,
} from "@/components/dashboard/project-actions";

export const metadata = {
  title: "Projects",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; clientId?: string }>;
}) {
  const { workspaceId } = await requireWorkspace();
  const dal = scopedDal(workspaceId);
  const params = await searchParams;

  const activeStatus = PROJECT_STATUSES.includes(
    params.status as ProjectStatus
  )
    ? (params.status as ProjectStatus)
    : undefined;

  const [clientOptions, projects] = await Promise.all([
    dal.clients.listOptions(),
    dal.projects.list({
      status: activeStatus,
      clientId: params.clientId || undefined,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Projects
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track project progress, milestones, and client deliverables.
          </p>
        </div>
        <ProjectFormDialog
          mode="create"
          clients={clientOptions}
          defaultClientId={params.clientId}
        />
      </div>

      {/* Status filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={
            params.clientId
              ? `/dashboard/projects?clientId=${params.clientId}`
              : "/dashboard/projects"
          }
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            !activeStatus
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
          }`}
        >
          All
        </Link>
        {PROJECT_STATUSES.map((status) => {
          const href = new URLSearchParams();
          href.set("status", status);
          if (params.clientId) href.set("clientId", params.clientId);
          return (
            <Link
              key={status}
              href={`/dashboard/projects?${href.toString()}`}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                activeStatus === status
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
              }`}
            >
              {PROJECT_STATUS_META[status].label}
            </Link>
          );
        })}
        {params.clientId && (
          <Link
            href="/dashboard/projects"
            className="ml-auto text-xs text-muted-foreground underline hover:text-slate-900"
          >
            Clear client filter
          </Link>
        )}
      </div>

      {clientOptions.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Users className="h-6 w-6" />
            </div>
            <CardTitle className="text-base">Add a client first</CardTitle>
            <CardDescription className="mx-auto max-w-sm">
              Every project belongs to a client. Create your first client before
              starting a project.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild>
              <Link href="/dashboard/clients">
                Go to Clients
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : projects.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <FolderKanban className="h-6 w-6" />
            </div>
            <CardTitle className="text-base">
              {activeStatus ? "No projects match this status" : "No projects yet"}
            </CardTitle>
            <CardDescription className="mx-auto max-w-sm">
              {activeStatus
                ? "Try clearing the filter or create a new project."
                : "Create your first project to organize milestones, files, and client messages."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <ProjectFormDialog
              mode="create"
              clients={clientOptions}
              defaultClientId={params.clientId}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => {
            const statusMeta = PROJECT_STATUS_META[project.status];
            return (
              <Card key={project.id} className="transition-shadow hover:shadow-md">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/projects/${project.id}`}
                        className="font-semibold text-slate-900 hover:underline"
                      >
                        {project.name}
                      </Link>
                      <Badge variant={statusMeta.badgeVariant}>
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Client:{" "}
                      <span className="font-medium text-slate-700">
                        {project.client.name}
                      </span>
                      {project.client.company
                        ? ` · ${project.client.company}`
                        : ""}
                    </p>
                    {project.description && (
                      <p className="line-clamp-1 text-sm text-slate-600">
                        {project.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CheckSquare className="h-3.5 w-3.5" />
                        {project._count.milestones} milestones
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" />
                        {project._count.assets} files
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {project._count.messages} messages
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <ProjectStatusSelect
                      projectId={project.id}
                      status={project.status}
                    />
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/dashboard/projects/${project.id}`}>
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
