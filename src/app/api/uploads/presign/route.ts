import { NextResponse } from "next/server";
import { getWorkspaceContextForApi, scopedDal } from "@/lib/dal";
import { presignUploadSchema } from "@/lib/validations/asset";
import {
  buildStorageKey,
  createSignedUploadUrl,
  isStorageConfigured,
} from "@/lib/storage";

export async function POST(request: Request) {
  const ctx = await getWorkspaceContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isStorageConfigured()) {
    return NextResponse.json(
      {
        error:
          "Object storage is not configured. Set S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY in your environment.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = presignUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid upload request.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const exists = await scopedDal(ctx.workspaceId).projects.exists(
    parsed.data.projectId
  );
  if (!exists) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const storageKey = buildStorageKey(
    ctx.workspaceId,
    parsed.data.projectId,
    parsed.data.name
  );

  try {
    const uploadUrl = await createSignedUploadUrl({
      key: storageKey,
      contentType: parsed.data.mime,
      contentLength: parsed.data.size,
    });

    return NextResponse.json({ uploadUrl, storageKey });
  } catch (err) {
    console.error("[uploads/presign] Failed to sign upload URL:", err);
    return NextResponse.json(
      { error: "Could not generate signed upload URL." },
      { status: 500 }
    );
  }
}
