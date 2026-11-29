import { NextResponse } from "next/server";
import { getWorkspaceContextForApi, scopedDal } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { createSignedDownloadUrl, isStorageConfigured } from "@/lib/storage";

export async function GET(
  request: Request,
  context: { params: Promise<{ assetId: string }> }
) {
  const { assetId } = await context.params;
  const { searchParams } = new URL(request.url);
  const portalToken = searchParams.get("token");

  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "Object storage is not configured." },
      { status: 503 }
    );
  }

  let asset: { name: string; storageKey: string } | null = null;

  if (portalToken) {
    // Passwordless client portal download: verify token owns this asset's project.
    const found = await prisma.asset.findFirst({
      where: {
        id: assetId,
        project: {
          client: { portalToken },
        },
      },
      select: { name: true, storageKey: true },
    });
    asset = found;
  } else {
    // Authenticated workspace member download: enforce workspaceId via DAL.
    const ctx = await getWorkspaceContextForApi();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const found = await scopedDal(ctx.workspaceId).assets.getById(assetId);
    if (found) {
      asset = { name: found.name, storageKey: found.storageKey };
    }
  }

  if (!asset) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  try {
    const downloadUrl = await createSignedDownloadUrl({
      key: asset.storageKey,
      fileName: asset.name,
    });
    return NextResponse.redirect(downloadUrl);
  } catch (err) {
    console.error("[assets/download] Failed to sign download URL:", err);
    return NextResponse.json(
      { error: "Could not generate download link." },
      { status: 500 }
    );
  }
}
