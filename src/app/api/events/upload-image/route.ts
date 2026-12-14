import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { checkStorageAvailability, BUCKETS } from "@/lib/storage/client";
import { uploadPublicPoster, validateUploadFile } from "@/lib/storage/media";

export async function POST(req: NextRequest) {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) {
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 }
    );
  }

  const storageCheck = await checkStorageAvailability(BUCKETS.PUBLIC);
  if (!storageCheck.available) {
    return NextResponse.json(
      { error: `Object storage unavailable: ${storageCheck.reason}` },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("image") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No image provided." }, { status: 400 });
    }

    const validation = validateUploadFile(file, "IMAGE");
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const key = `buddy-connect/posters/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}.${validation.ext}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadPublicPoster(key, buffer, file.type);

    return NextResponse.json({ url: uploaded.url, key: uploaded.key });
  } catch (err) {
    console.error("Poster upload error:", err);
    return NextResponse.json({ error: "Poster upload failed." }, { status: 500 });
  }
}
