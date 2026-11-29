import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { getWorkspaceContextForApi, scopedDal } from "@/lib/dal";
import { completeUploadSchema } from "@/lib/validations/asset";

export async function POST(request: Request) {
  const ctx = await getWorkspaceContextForApi();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = completeUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid asset metadata.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  // Enforce tenant + project prefix on storageKey to prevent key spoofing or traversal.
  const expectedPrefix = `workspaces/${ctx.workspaceId}/projects/${parsed.data.projectId}/`;
  if (
    !parsed.data.storageKey.startsWith(expectedPrefix) ||
    parsed.data.storageKey.includes("..")
  ) {
    return NextResponse.json(
      { error: "Invalid storage key for this project." },
      { status: 403 }
    );
  }

  try {
    const asset = await scopedDal(ctx.workspaceId).assets.create({
      projectId: parsed.data.projectId,
      name: parsed.data.name,
      storageKey: parsed.data.storageKey,
      mime: parsed.data.mime,
      size: parsed.data.size,
      uploadedBy: ctx.user.id,
    });

    revalidatePath(`/dashboard/projects/${parsed.data.projectId}`);
    revalidatePath("/dashboard/files");
    revalidatePath("/dashboard");

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This file upload has already been recorded." },
        { status: 409 }
      );
    }
    console.error("[uploads/complete] Failed to save asset:", err);
    return NextResponse.json(
      { error: "Could not save uploaded file." },
      { status: 500 }
    );
  }
}
