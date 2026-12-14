import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { media } from "@/db/schema";
import { authorizeEventCoordinator } from "@/lib/auth/permissions";
import { getMediaSignedUrl } from "@/lib/storage/media";
import { eq } from "drizzle-orm";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [item] = await db
    .select()
    .from(media)
    .where(eq(media.id, id))
    .limit(1);

  if (!item) {
    return NextResponse.json({ error: "Media not found." }, { status: 404 });
  }

  // Keep unpublished media private to Admin or assigned activity coordinators
  if (item.status !== "APPROVED") {
    const authz = await authorizeEventCoordinator(item.eventId);
    if (!authz) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
  }

  if (item.externalUrl) {
    return NextResponse.redirect(item.externalUrl);
  }

  if (!item.objectKey) {
    return NextResponse.json({ error: "No media object key." }, { status: 404 });
  }

  const signedUrl = await getMediaSignedUrl(item.objectKey, true, 900);
  return NextResponse.redirect(signedUrl);
}
