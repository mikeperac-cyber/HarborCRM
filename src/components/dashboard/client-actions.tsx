"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import {
  Check,
  Copy,
  Loader2,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
} from "lucide-react";
import {
  createClientAction,
  deleteClientAction,
  regeneratePortalTokenAction,
  sendClientPortalEmailAction,
  updateClientAction,
} from "@/actions/clients";
import type { ActionState } from "@/actions/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type ClientRow = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  portalToken: string;
  createdAt: Date;
  _count: {
    projects: number;
    invoices: number;
  };
};

const initialState: ActionState = {};

export function ClientFormDialog({
  mode,
  client,
  disabled,
}: {
  mode: "create" | "edit";
  client?: ClientRow;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const actionFn = mode === "create" ? createClientAction : updateClientAction;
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
          <Button disabled={disabled}>
            <Plus className="h-4 w-4" />
            Add client
          </Button>
        ) : (
          <Button variant="ghost" size="icon" aria-label={`Edit ${client?.name}`}>
            <Pencil className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Add a new client" : "Edit client"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Each client automatically gets a unique, passwordless portal link."
              : "Update this client's contact details."}
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4">
          {mode === "edit" && client && (
            <input type="hidden" name="id" value={client.id} />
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
            <Label htmlFor={`client-name-${mode}`}>Full name</Label>
            <Input
              id={`client-name-${mode}`}
              name="name"
              placeholder="Maya Chen"
              defaultValue={client?.name ?? ""}
              required
              disabled={isPending}
            />
            {state.fieldErrors?.name?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.name[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`client-email-${mode}`}>Email address</Label>
            <Input
              id={`client-email-${mode}`}
              name="email"
              type="email"
              placeholder="maya@acmecorp.io"
              defaultValue={client?.email ?? ""}
              required
              disabled={isPending}
            />
            {state.fieldErrors?.email?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.email[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`client-company-${mode}`}>
              Company <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id={`client-company-${mode}`}
              name="company"
              placeholder="Acme Corp"
              defaultValue={client?.company ?? ""}
              disabled={isPending}
            />
            {state.fieldErrors?.company?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.company[0]}
              </p>
            )}
          </div>

          {mode === "create" && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="sendPortalEmail"
                className="h-4 w-4 rounded border-slate-300"
                disabled={isPending}
              />
              Email magic portal link to client now
            </label>
          )}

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
              {mode === "create" ? "Create client" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ClientRowActions({ client }: { client: ClientRow }) {
  const [copied, setCopied] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [isEmailing, startEmail] = useTransition();
  const [isRotating, startRotate] = useTransition();
  const [isDeleting, startDelete] = useTransition();

  function handleCopyPortalLink() {
    const url = `${window.location.origin}/portal/${client.portalToken}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleSendPortalEmail() {
    startEmail(async () => {
      const res = await sendClientPortalEmailAction(client.id);
      if (res.success) {
        setEmailSent(true);
        setTimeout(() => setEmailSent(false), 2500);
      } else if (res.error) {
        window.alert(res.error);
      }
    });
  }

  function handleRegenerateToken() {
    if (
      !window.confirm(
        `Regenerate portal link for ${client.name}? Their previous link will stop working immediately.`
      )
    ) {
      return;
    }
    startRotate(async () => {
      await regeneratePortalTokenAction(client.id);
    });
  }

  function handleDelete() {
    if (
      !window.confirm(
        `Delete ${client.name}? This will also remove all their projects, milestones, files, and messages.`
      )
    ) {
      return;
    }
    startDelete(async () => {
      await deleteClientAction(client.id);
    });
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleSendPortalEmail}
        disabled={isEmailing || isRotating || isDeleting}
        title={`Email portal link to ${client.email}`}
      >
        {isEmailing ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : emailSent ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            Sent
          </>
        ) : (
          <>
            <Mail className="h-3.5 w-3.5" />
            Email link
          </>
        )}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopyPortalLink}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            Copy portal link
          </>
        )}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Open portal"
        asChild
      >
        <a
          href={`/portal/${client.portalToken}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open portal for ${client.name}`}
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Regenerate portal link"
        onClick={handleRegenerateToken}
        disabled={isRotating || isDeleting}
        aria-label={`Regenerate portal link for ${client.name}`}
      >
        <RefreshCw className={`h-4 w-4 ${isRotating ? "animate-spin" : ""}`} />
      </Button>
      <ClientFormDialog mode="edit" client={client} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Delete client"
        onClick={handleDelete}
        disabled={isDeleting || isRotating}
        className="text-muted-foreground hover:text-destructive"
        aria-label={`Delete ${client.name}`}
      >
        {isDeleting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
