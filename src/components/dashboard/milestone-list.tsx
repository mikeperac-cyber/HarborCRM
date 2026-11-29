"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { Calendar, CheckCircle2, Circle, Clock, Loader2, Plus, Trash2 } from "lucide-react";
import type { MilestoneStatus } from "@prisma/client";
import {
  createMilestoneAction,
  deleteMilestoneAction,
  updateMilestoneStatusAction,
} from "@/actions/projects";
import type { ActionState } from "@/actions/workspace";
import {
  MILESTONE_STATUSES,
  MILESTONE_STATUS_META,
} from "@/lib/validations/project";
import { formatUtcDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";

export type MilestoneItem = {
  id: string;
  title: string;
  status: MilestoneStatus;
  dueDate: Date | null;
};

const initialState: ActionState = {};

function StatusIcon({ status }: { status: MilestoneStatus }) {
  if (status === "done") {
    return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
  }
  if (status === "in_progress") {
    return <Clock className="h-4 w-4 text-amber-600" />;
  }
  return <Circle className="h-4 w-4 text-slate-400" />;
}

function MilestoneRow({
  milestone,
  projectId,
}: {
  milestone: MilestoneItem;
  projectId: string;
}) {
  const [isUpdating, startUpdate] = useTransition();
  const [isDeleting, startDelete] = useTransition();

  return (
    <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2.5">
        <div className="mt-0.5 shrink-0">
          <StatusIcon status={milestone.status} />
        </div>
        <div className="min-w-0">
          <p
            className={`text-sm font-medium ${
              milestone.status === "done"
                ? "text-muted-foreground line-through"
                : "text-slate-900"
            }`}
          >
            {milestone.title}
          </p>
          {milestone.dueDate && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              Due {formatUtcDate(milestone.dueDate)}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <NativeSelect
          aria-label={`Status for ${milestone.title}`}
          value={milestone.status}
          disabled={isUpdating || isDeleting}
          onChange={(e) => {
            const nextStatus = e.target.value as MilestoneStatus;
            startUpdate(async () => {
              await updateMilestoneStatusAction(
                milestone.id,
                projectId,
                nextStatus
              );
            });
          }}
          className="h-8 w-32 text-xs"
        >
          {MILESTONE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {MILESTONE_STATUS_META[s].label}
            </option>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isDeleting || isUpdating}
          onClick={() =>
            startDelete(async () => {
              await deleteMilestoneAction(milestone.id, projectId);
            })
          }
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          aria-label={`Delete milestone ${milestone.title}`}
        >
          {isDeleting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
    </div>
  );
}

export function MilestoneList({
  projectId,
  milestones,
}: {
  projectId: string;
  milestones: MilestoneItem[];
}) {
  const [state, formAction, isPending] = useActionState(
    createMilestoneAction,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <div className="space-y-4">
      <form
        ref={formRef}
        action={formAction}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input type="hidden" name="projectId" value={projectId} />
        <Input
          name="title"
          placeholder="Add a milestone (e.g. Wireframe sign-off)"
          required
          disabled={isPending}
          className="flex-1"
        />
        <Input
          name="dueDate"
          type="date"
          aria-label="Due date"
          disabled={isPending}
          className="sm:w-40"
        />
        <Button type="submit" disabled={isPending} className="shrink-0">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Add
        </Button>
      </form>

      {state.error && (
        <p className="text-xs text-destructive">{state.error}</p>
      )}

      {milestones.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-sm text-muted-foreground">
          No milestones yet. Add milestones above to show progress in your
          client&apos;s portal.
        </p>
      ) : (
        <div className="divide-y divide-slate-200">
          {milestones.map((m) => (
            <MilestoneRow key={m.id} milestone={m} projectId={projectId} />
          ))}
        </div>
      )}
    </div>
  );
}
