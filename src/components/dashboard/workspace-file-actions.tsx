"use client";

import { useState, useTransition } from "react";
import { Download, Loader2, Trash2 } from "lucide-react";
import { deleteAssetAction } from "@/actions/assets";
import { Button } from "@/components/ui/button";

export function WorkspaceFileActions({
  assetId,
  assetName,
}: {
  assetId: string;
  assetName: string;
}) {
  const [isDeleting, startDelete] = useTransition();
  const [confirming, setConfirming] = useState(false);

  function handleDelete() {
    if (!window.confirm(`Delete "${assetName}"?`)) return;
    setConfirming(true);
    startDelete(async () => {
      await deleteAssetAction(assetId);
      setConfirming(false);
    });
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="outline" size="sm" asChild>
        <a href={`/api/assets/${assetId}/download`}>
          <Download className="h-3.5 w-3.5" />
          Download
        </a>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={isDeleting || confirming}
        onClick={handleDelete}
        className="text-muted-foreground hover:text-destructive"
        aria-label={`Delete ${assetName}`}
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
