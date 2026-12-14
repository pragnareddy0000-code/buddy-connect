import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { certificates, events } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json(
      { error: "Provide a certificate verification code." },
      { status: 400 }
    );
  }

  const [row] = await db
    .select({
      verificationCode: certificates.verificationCode,
      recipientName: certificates.recipientName,
      institution: certificates.institution,
      issuedAt: certificates.issuedAt,
      eventTitle: events.title,
    })
    .from(certificates)
    .innerJoin(events, eq(certificates.eventId, events.id))
    .where(eq(certificates.verificationCode, code))
    .limit(1);

  if (!row) {
    return NextResponse.json({ valid: false, error: "Certificate not found." }, { status: 404 });
  }

  return NextResponse.json({
    valid: true,
    ...row,
  });
}
