"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { updateWorkspaceAction, type ActionState } from "@/actions/workspace";
import { BRAND_COLOR_PRESETS } from "@/lib/validations/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function WorkspaceSettingsForm({
  defaultName,
  slug,
  defaultBrandColor,
  defaultLogoUrl,
}: {
  defaultName: string;
  slug: string;
  defaultBrandColor: string;
  defaultLogoUrl: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    updateWorkspaceAction,
    initialState
  );
  const [name, setName] = useState(defaultName);
  const [brandColor, setBrandColor] = useState(defaultBrandColor);
  const [logoUrl, setLogoUrl] = useState(defaultLogoUrl ?? "");

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          Workspace branding saved.
        </div>
      )}

      {/* Live Portal Header Preview */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Client Portal Header Preview
        </p>
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            {logoUrl && logoUrl.startsWith("https://") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={name || "Workspace logo"}
                className="h-8 w-8 rounded-lg object-cover"
              />
            ) : (
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >
                {(name || "H").slice(0, 1).toUpperCase()}
              </span>
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {name || "Your Studio"}
              </p>
              <p className="text-[11px] text-muted-foreground">Client Portal</p>
            </div>
          </div>
          <span
            className="rounded-md px-2.5 py-1 text-xs font-medium text-white"
            style={{ backgroundColor: brandColor }}
          >
            Primary Accent
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">Workspace name</Label>
        <Input
          id="name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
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
        <Label htmlFor="brandColor">Brand accent color</Label>
        <div className="flex flex-wrap items-center gap-2">
          {BRAND_COLOR_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              title={preset.name}
              onClick={() => setBrandColor(preset.value)}
              className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-105 ${
                brandColor.toLowerCase() === preset.value
                  ? "border-slate-900 ring-2 ring-slate-900/20"
                  : "border-white shadow-sm"
              }`}
              style={{ backgroundColor: preset.value }}
              aria-label={`Select ${preset.name} (${preset.value})`}
            />
          ))}
          <Input
            id="brandColor"
            name="brandColor"
            value={brandColor}
            onChange={(e) => setBrandColor(e.target.value)}
            placeholder="#0f172a"
            className="ml-1 w-28 font-mono text-xs"
            disabled={isPending}
          />
        </div>
        {state.fieldErrors?.brandColor?.[0] && (
          <p className="text-xs text-destructive">
            {state.fieldErrors.brandColor[0]}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="logoUrl">
          Logo URL <span className="text-muted-foreground">(optional HTTPS image)</span>
        </Label>
        <Input
          id="logoUrl"
          name="logoUrl"
          type="url"
          placeholder="https://yourdomain.com/logo.png"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          disabled={isPending}
        />
        {state.fieldErrors?.logoUrl?.[0] && (
          <p className="text-xs text-destructive">
            {state.fieldErrors.logoUrl[0]}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug">Workspace slug</Label>
        <Input id="slug" value={slug} disabled className="bg-slate-50" />
        <p className="text-xs text-muted-foreground">
          Used to identify your workspace internally.
        </p>
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Save changes
      </Button>
    </form>
  );
}
