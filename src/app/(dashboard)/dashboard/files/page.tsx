import Link from "next/link";
import { FileText, FolderKanban, ArrowRight } from "lucide-react";
import { requireWorkspace, scopedDal } from "@/lib/dal";
import { formatBytes } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WorkspaceFileActions } from "@/components/dashboard/workspace-file-actions";

export const metadata = {
  title: "Files",
};

export default async function FilesPage() {
  const { workspaceId } = await requireWorkspace();
  const assets = await scopedDal(workspaceId).assets.listByWorkspace();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Files
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            All deliverables uploaded across your client projects.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard/projects">
            Upload in a Project
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      {assets.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <FileText className="h-6 w-6" />
            </div>
            <CardTitle className="text-base">No files uploaded yet</CardTitle>
            <CardDescription className="mx-auto max-w-sm">
              Open any project to upload deliverables via signed S3/R2 links.
              Uploaded files automatically appear in the client&apos;s portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild>
              <Link href="/dashboard/projects">Go to Projects</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="divide-y divide-slate-200">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {asset.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <Link
                        href={`/dashboard/projects/${asset.project.id}`}
                        className="inline-flex items-center gap-1 hover:text-slate-900 hover:underline"
                      >
                        <FolderKanban className="h-3.5 w-3.5" />
                        {asset.project.name}
                      </Link>
                      <span>{asset.project.client.name}</span>
                      <span>{formatBytes(asset.size)}</span>
                      <span>
                        {new Date(asset.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <WorkspaceFileActions
                  assetId={asset.id}
                  assetName={asset.name}
                />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
