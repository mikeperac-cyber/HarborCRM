import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  MessageSquare,
} from "lucide-react";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import { PROJECT_STATUS_META } from "@/lib/validations/project";
import { isStorageConfigured } from "@/lib/storage";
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
  DeleteProjectButton,
  ProjectFormDialog,
  ProjectStatusSelect,
} from "@/components/dashboard/project-actions";
import { MilestoneList } from "@/components/dashboard/milestone-list";
import { ProjectFiles } from "@/components/dashboard/project-files";
import { ProjectMessages } from "@/components/dashboard/project-messages";

export const metadata = {
  title: "Project Details",
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { workspaceId } = await requireWorkspace();
  const { projectId } = await params;
  const dal = scopedDal(workspaceId);

  const [project, clientOptions] = await Promise.all([
    dal.projects.getById(projectId),
    dal.clients.listOptions(),
  ]);

  if (!project) {
    notFound();
  }

  const statusMeta = PROJECT_STATUS_META[project.status];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {project.name}
            </h1>
            <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Client:{" "}
            <span className="font-medium text-slate-700">
              {project.client.name}
            </span>
            {project.client.company ? ` · ${project.client.company}` : ""} (
            {project.client.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ProjectStatusSelect projectId={project.id} status={project.status} />
          <Button variant="outline" size="sm" asChild>
            <a
              href={`/portal/${project.client.portalToken}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Client Portal
            </a>
          </Button>
          <ProjectFormDialog
            mode="edit"
            clients={clientOptions}
            project={{
              id: project.id,
              clientId: project.clientId,
              name: project.name,
              status: project.status,
              description: project.description,
            }}
          />
          <DeleteProjectButton
            projectId={project.id}
            projectName={project.name}
            redirectAfter
          />
        </div>
      </div>

      {project.description && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {project.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Milestones CRUD */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Milestones</CardTitle>
          <CardDescription>
            Track key deliverables and target dates shared with your client.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MilestoneList
            projectId={project.id}
            milestones={project.milestones}
          />
        </CardContent>
      </Card>

      {/* Files & Messages preview sections (wired in M3 & M4) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-500" />
                <CardTitle className="text-base">Files</CardTitle>
              </div>
              <Badge variant="secondary">{project.assets.length}</Badge>
            </div>
            <CardDescription>
              Files uploaded here are immediately downloadable in your
              client&apos;s portal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProjectFiles
              projectId={project.id}
              assets={project.assets}
              storageConfigured={isStorageConfigured()}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-slate-500" />
                <CardTitle className="text-base">Messages</CardTitle>
              </div>
              <Badge variant="secondary">{project.messages.length}</Badge>
            </div>
            <CardDescription>
              Two-way conversation synced directly with your client&apos;s
              portal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProjectMessages
              projectId={project.id}
              clientName={project.client.name}
              messages={project.messages}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
