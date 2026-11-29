"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { deleteAssetAction } from "@/actions/assets";
import { formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type ProjectAssetItem = {
  id: string;
  name: string;
  mime: string;
  size: number;
  createdAt: Date;
};

type UploadItem = {
  id: string;
  name: string;
  status: "uploading" | "done" | "error";
  error?: string;
};

export function ProjectFiles({
  projectId,
  assets,
  storageConfigured,
}: {
  projectId: string;
  assets: ProjectAssetItem[];
  storageConfigured: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<UploadItem[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [, startDeleteTransition] = useTransition();

  const isUploading = queue.some((item) => item.status === "uploading");

  async function uploadSingleFile(file: File, itemId: string) {
    try {
      const mime = file.type || "application/octet-stream";

      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          name: file.name,
          mime,
          size: file.size,
        }),
      });

      const presignData = await presignRes.json();
      if (!presignRes.ok) {
        throw new Error(presignData.error || "Failed to initialize upload.");
      }

      const putRes = await fetch(presignData.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": mime },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error(
          `Direct storage upload failed (HTTP ${putRes.status}). Check bucket CORS.`
        );
      }

      const completeRes = await fetch("/api/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          name: file.name,
          storageKey: presignData.storageKey,
          mime,
          size: file.size,
        }),
      });

      const completeData = await completeRes.json();
      if (!completeRes.ok) {
        throw new Error(completeData.error || "Failed to save file record.");
      }

      setQueue((prev) =>
        prev.map((q) => (q.id === itemId ? { ...q, status: "done" } : q))
      );
    } catch (err) {
      setQueue((prev) =>
        prev.map((q) =>
          q.id === itemId
            ? {
                ...q,
                status: "error",
                error: err instanceof Error ? err.message : "Upload failed.",
              }
            : q
        )
      );
    }
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !storageConfigured) return;

    const files = Array.from(fileList);
    const items: UploadItem[] = files.map((file, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      name: file.name,
      status: "uploading",
    }));

    setQueue(items);
    await Promise.all(
      files.map((file, idx) => uploadSingleFile(file, items[idx].id))
    );

    if (inputRef.current) {
      inputRef.current.value = "";
    }
    router.refresh();
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (!storageConfigured || isUploading) return;
    void handleFiles(e.dataTransfer.files);
  }

  function handleDelete(asset: ProjectAssetItem) {
    if (!window.confirm(`Delete "${asset.name}"?`)) return;
    setDeletingId(asset.id);
    startDeleteTransition(async () => {
      await deleteAssetAction(asset.id);
      setDeletingId(null);
    });
  }

  return (
    <div className="space-y-4">
      {!storageConfigured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Configure <code>S3_BUCKET</code>, <code>S3_ACCESS_KEY_ID</code>, and{" "}
            <code>S3_SECRET_ACCESS_KEY</code> in <code>.env</code> to enable
            direct file uploads and downloads.
          </p>
        </div>
      )}

      {/* Drag-and-drop multi-file zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (storageConfigured && !isUploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
          dragging
            ? "border-slate-900 bg-slate-100/80"
            : "border-slate-200 bg-slate-50/70"
        }`}
      >
        <UploadCloud className="h-6 w-6 text-slate-500" />
        <div>
          <p className="text-sm font-medium text-slate-800">
            Drop files here or click to upload
          </p>
          <p className="text-xs text-muted-foreground">
            Multi-file signed upload to S3/R2 · up to 50 MB per file
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
          disabled={!storageConfigured || isUploading}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!storageConfigured || isUploading}
          onClick={() => inputRef.current?.click()}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : (
            "Choose files"
          )}
        </Button>
      </div>

      {/* Inline upload status list */}
      {queue.length > 0 && (
        <ul className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-3 text-xs">
          {queue.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2"
            >
              <span className="truncate font-medium text-slate-800">
                {item.name}
              </span>
              {item.status === "uploading" && (
                <span className="inline-flex shrink-0 items-center gap-1 text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading
                </span>
              )}
              {item.status === "done" && (
                <span className="inline-flex shrink-0 items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Uploaded
                </span>
              )}
              {item.status === "error" && (
                <span className="shrink-0 text-destructive">
                  {item.error || "Failed"}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {assets.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          No files uploaded to this project yet.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {assets.map((asset) => (
            <li
              key={asset.id}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {asset.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(asset.size)} ·{" "}
                    {new Date(asset.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  asChild
                  title="Download file"
                >
                  <a
                    href={`/api/assets/${asset.id}/download`}
                    aria-label={`Download ${asset.name}`}
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={deletingId === asset.id}
                  onClick={() => handleDelete(asset)}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label={`Delete ${asset.name}`}
                >
                  {deletingId === asset.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
