import {
  uploadToStorage,
  getPresignedDownloadUrl,
  getPublicStorageUrl,
  BUCKETS,
} from "./client";

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const ALLOWED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
]);

export function validateUploadFile(
  file: File,
  kind: "IMAGE" | "MEDIA"
): { ok: true; ext: string } | { ok: false; error: string } {
  if (!file || file.size === 0) {
    return { ok: false, error: "Please select a non-empty file." };
  }
  const allowed = kind === "IMAGE" ? ALLOWED_IMAGE_TYPES : ALLOWED_MEDIA_TYPES;
  if (!allowed.has(file.type)) {
    return {
      ok: false,
      error:
        kind === "IMAGE"
          ? "Only JPG, PNG, or WebP images are allowed."
          : "Only JPG, PNG, WebP images or MP4/WebM videos are allowed.",
    };
  }
  const isVideo = file.type.startsWith("video/");
  const maxSize = isVideo ? MAX_VIDEO_UPLOAD_BYTES : MAX_IMAGE_UPLOAD_BYTES;
  if (file.size > maxSize) {
    return {
      ok: false,
      error: isVideo
        ? "Video files must be 25 MB or smaller."
        : "Image files must be 5 MB or smaller.",
    };
  }
  const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") || "bin";
  return { ok: true, ext };
}

export async function uploadUnpublishedMedia(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  // Keep unpublished media in the private bucket until admin approves publication
  return await uploadToStorage(key, buffer, contentType, BUCKETS.PRIVATE);
}

export async function uploadPublicPoster(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<{ key: string; url: string }> {
  await uploadToStorage(key, buffer, contentType, BUCKETS.PUBLIC);
  return { key, url: getPublicStorageUrl(key, BUCKETS.PUBLIC) };
}

export async function uploadCertificatePdf(
  verificationCode: string,
  pdfBuffer: Buffer
): Promise<string> {
  const path = `buddy-connect/certificates/${verificationCode}.pdf`;
  return await uploadToStorage(path, pdfBuffer, "application/pdf", BUCKETS.PRIVATE);
}

export async function getMediaSignedUrl(
  objectKey: string,
  isPrivate = true,
  expiresIn = 3600
): Promise<string> {
  return await getPresignedDownloadUrl(
    objectKey,
    expiresIn,
    isPrivate ? BUCKETS.PRIVATE : BUCKETS.PUBLIC
  );
}
