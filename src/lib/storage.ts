import crypto from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export function isStorageConfigured(): boolean {
  return Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
  );
}

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client {
  if (cachedClient) return cachedClient;

  if (!isStorageConfigured()) {
    throw new Error(
      "Object storage is not configured. Set S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY."
    );
  }

  cachedClient = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });

  return cachedClient;
}

export function sanitizeFileName(fileName: string): string {
  const base = fileName.replace(/[/\\]/g, "_").trim();
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return safe.slice(0, 120) || "file";
}

export function buildStorageKey(
  workspaceId: string,
  projectId: string,
  fileName: string
): string {
  const unique = crypto.randomUUID();
  return `workspaces/${workspaceId}/projects/${projectId}/${unique}-${sanitizeFileName(fileName)}`;
}

export async function createSignedUploadUrl(params: {
  key: string;
  contentType: string;
  contentLength: number;
}): Promise<string> {
  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET!,
    Key: params.key,
    ContentType: params.contentType,
    ContentLength: params.contentLength,
  });

  return getSignedUrl(client, command, { expiresIn: 300 });
}

export async function createSignedDownloadUrl(params: {
  key: string;
  fileName: string;
}): Promise<string> {
  const client = getS3Client();
  const safeName = sanitizeFileName(params.fileName);
  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET!,
    Key: params.key,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
  });

  return getSignedUrl(client, command, { expiresIn: 900 });
}

export async function deleteStorageObject(key: string): Promise<void> {
  if (!isStorageConfigured()) return;
  try {
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET!,
        Key: key,
      })
    );
  } catch (err) {
    console.warn(`[storage] Failed to delete object ${key}:`, err);
  }
}
