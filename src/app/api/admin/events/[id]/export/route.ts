import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { db } from "@/db";
import { events, registrations, profiles, attendance } from "@/db/schema";
import { logAudit } from "@/lib/audit";
import { formatISTDateTime } from "@/lib/date";
import { eq, asc } from "drizzle-orm";
import ExcelJS from "exceljs";

function sanitizeCell(val: string | null | undefined): string {
  if (!val) return "";
  const str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) {
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 403 }
    );
  }

  const { id: eventId } = await params;
  const [ev] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!ev) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const rows = await db
    .select({
      registrationCode: registrations.registrationCode,
      status: registrations.status,
      confirmedAt: registrations.confirmedAt,
      name: profiles.name,
      institution: profiles.institution,
      department: profiles.department,
      year: profiles.year,
      checkedInAt: attendance.checkedInAt,
    })
    .from(registrations)
    .innerJoin(profiles, eq(registrations.participantId, profiles.id))
    .leftJoin(attendance, eq(attendance.registrationId, registrations.id))
    .where(eq(registrations.eventId, eventId))
    .orderBy(asc(registrations.confirmedAt));

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet("Activity Roster");
  ws.columns = [
    { header: "Pass Code", key: "code", width: 16 },
    { header: "Student Name", key: "name", width: 26 },
    { header: "Institution", key: "institution", width: 32 },
    { header: "Department", key: "department", width: 18 },
    { header: "Year", key: "year", width: 14 },
    { header: "Registration Status", key: "status", width: 16 },
    { header: "Checked In", key: "checkedIn", width: 24 },
  ];

  for (const r of rows) {
    ws.addRow({
      code: sanitizeCell(r.registrationCode),
      name: sanitizeCell(r.name),
      institution: sanitizeCell(r.institution || "-"),
      department: sanitizeCell(r.department || "-"),
      year: sanitizeCell(r.year || "-"),
      status: sanitizeCell(r.status),
      checkedIn: r.checkedInAt ? formatISTDateTime(r.checkedInAt) : "Not checked in",
    });
  }

  await logAudit({
    actorId: actor.user.id,
    action: "ROSTER_EXPORTED",
    targetType: "event",
    targetId: eventId,
    metadata: { rowCount: rows.length, format: "xlsx" },
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeName = ev.title.replace(/[^a-zA-Z0-9]+/g, "_");

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="BuddyConnect_${safeName}_Roster.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
