"use client";

import { useActionState, useState } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import { createWorkspaceAction, type ActionState } from "@/actions/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/utils";

const initialState: ActionState = {};

export function WorkspaceOnboardingForm() {
  const [state, formAction, isPending] = useActionState(
    createWorkspaceAction,
    initialState
  );
  const [name, setName] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slug, setSlug] = useState("");

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  }

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Studio or agency name</Label>
        <Input
          id="name"
          name="name"
          placeholder="Northstar Creative Studio"
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          required
          disabled={isPending}
        />
        <p className="text-xs text-muted-foreground">
          This name is displayed at the top of your client portals.
        </p>
        {state.fieldErrors?.name?.[0] && (
          <p className="text-xs text-destructive">
            {state.fieldErrors.name[0]}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug">Workspace URL slug</Label>
        <div className="flex items-center rounded-md border border-input bg-slate-50/70">
          <span className="px-3 text-xs text-muted-foreground">
            harbor.app/
          </span>
          <Input
            id="slug"
            name="slug"
            placeholder="northstar-studio"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
            className="border-0 bg-white shadow-none focus-visible:ring-0"
            disabled={isPending}
          />
        </div>
        {state.fieldErrors?.slug?.[0] && (
          <p className="text-xs text-destructive">
            {state.fieldErrors.slug[0]}
          </p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            Create workspace
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
