"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { ProjectStatus } from "@prisma/client";
import {
  createProjectAction,
  deleteProjectAction,
  updateProjectAction,
  updateProjectStatusAction,
} from "@/actions/projects";
import type { ActionState } from "@/actions/workspace";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_META,
} from "@/lib/validations/project";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type ClientOption = {
  id: string;
  name: string;
  company: string | null;
};

export type EditableProject = {
  id: string;
  clientId: string;
  name: string;
  status: ProjectStatus;
  description: string | null;
};

const initialState: ActionState = {};

export function ProjectFormDialog({
  mode,
  clients,
  project,
  defaultClientId,
}: {
  mode: "create" | "edit";
  clients: ClientOption[];
  project?: EditableProject;
  defaultClientId?: string;
}) {
  const [open, setOpen] = useState(false);
  const actionFn =
    mode === "create" ? createProjectAction : updateProjectAction;
  const [state, formAction, isPending] = useActionState(actionFn, initialState);

  useEffect(() => {
    if (state.success) {
      setOpen(false);
    }
  }, [state.success]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {mode === "create" ? (
          <Button disabled={clients.length === 0}>
            <Plus className="h-4 w-4" />
            New project
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Create a project" : "Edit project"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Projects are visible inside your client's passwordless portal."
              : "Update the project details, assigned client, or status."}
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4">
          {mode === "edit" && project && (
            <input type="hidden" name="id" value={project.id} />
          )}

          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {state.error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor={`project-name-${mode}`}>Project name</Label>
            <Input
              id={`project-name-${mode}`}
              name="name"
              placeholder="Brand Refresh & Web Launch"
              defaultValue={project?.name ?? ""}
              required
              disabled={isPending}
            />
            {state.fieldErrors?.name?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.name[0]}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`project-client-${mode}`}>Client</Label>
              <NativeSelect
                id={`project-client-${mode}`}
                name="clientId"
                defaultValue={
                  project?.clientId ?? defaultClientId ?? clients[0]?.id ?? ""
                }
                required
                disabled={isPending}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company ? ` (${c.company})` : ""}
                  </option>
                ))}
              </NativeSelect>
              {state.fieldErrors?.clientId?.[0] && (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.clientId[0]}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`project-status-${mode}`}>Status</Label>
              <NativeSelect
                id={`project-status-${mode}`}
                name="status"
                defaultValue={project?.status ?? "not_started"}
                disabled={isPending}
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PROJECT_STATUS_META[s].label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`project-desc-${mode}`}>
              Description{" "}
              <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id={`project-desc-${mode}`}
              name="description"
              placeholder="Scope, goals, and key deliverables for this engagement..."
              defaultValue={project?.description ?? ""}
              disabled={isPending}
            />
            {state.fieldErrors?.description?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.description[0]}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Create project" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ProjectStatusSelect({
  projectId,
  status,
}: {
  projectId: string;
  status: ProjectStatus;
}) {
  const [value, setValue] = useState<ProjectStatus>(status);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setValue(status);
  }, [status]);

  function handleChange(nextStatus: ProjectStatus) {
    setValue(nextStatus);
    startTransition(async () => {
      await updateProjectStatusAction(projectId, nextStatus);
    });
  }

  return (
    <div className="relative inline-flex items-center">
      <NativeSelect
        aria-label="Project status"
        value={value}
        onChange={(e) => handleChange(e.target.value as ProjectStatus)}
        disabled={isPending}
        className="h-8 w-36 text-xs"
      >
        {PROJECT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {PROJECT_STATUS_META[s].label}
          </option>
        ))}
      </NativeSelect>
      {isPending && (
        <Loader2 className="ml-1.5 h-3.5 w-3.5 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}

export function DeleteProjectButton({
  projectId,
  projectName,
  redirectAfter = false,
}: {
  projectId: string;
  projectName: string;
  redirectAfter?: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (
      !window.confirm(
        `Delete project "${projectName}"? All milestones, files, and messages in this project will be removed.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      await deleteProjectAction(projectId, redirectAfter);
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleDelete}
      disabled={isPending}
      className="text-destructive hover:bg-red-50 hover:text-destructive"
    >
      {isPending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
      Delete
    </Button>
  );
}
