import { NextRequest, NextResponse } from "next/server";
import { authorizeEventCoordinator } from "@/lib/auth/permissions";
import { checkStorageAvailability, BUCKETS } from "@/lib/storage/client";
import { uploadUnpublishedMedia, validateUploadFile } from "@/lib/storage/media";

export async function POST(req: NextRequest) {
  const storageCheck = await checkStorageAvailability(BUCKETS.PRIVATE);
  if (!storageCheck.available) {
    return NextResponse.json(
      { error: `Object storage unavailable: ${storageCheck.reason}` },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const eventId = (formData.get("eventId") as string)?.trim();
    const file = formData.get("file") as File | null;

    if (!eventId || !file) {
      return NextResponse.json(
        { error: "Activity ID and file are required." },
        { status: 400 }
      );
    }

    const authz = await authorizeEventCoordinator(eventId);
    if (!authz) {
      return NextResponse.json(
        { error: "Forbidden: You are not assigned to this activity." },
        { status: 403 }
      );
    }

    const validation = validateUploadFile(file, "MEDIA");
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const key = `buddy-connect/media/${eventId}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}.${validation.ext}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    // Stored in private bucket until admin approves publication
    await uploadUnpublishedMedia(key, buffer, file.type);

    return NextResponse.json({ objectKey: key });
  } catch (err) {
    console.error("Media upload error:", err);
    return NextResponse.json({ error: "Media upload failed." }, { status: 500 });
  }
}
