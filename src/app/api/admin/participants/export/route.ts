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

export async function GET(request: NextRequest) {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) {
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 403 }
    );
  }

  const eventId = request.nextUrl.searchParams.get("eventId") || "ALL";
  const attendanceFilter = request.nextUrl.searchParams.get("attendance") || "ALL";

  const rows = await db
    .select({
      registrationCode: registrations.registrationCode,
      eventId: events.id,
      eventTitle: events.title,
      status: registrations.status,
      name: profiles.name,
      institution: profiles.institution,
      department: profiles.department,
      year: profiles.year,
      checkedInAt: attendance.checkedInAt,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .innerJoin(profiles, eq(registrations.participantId, profiles.id))
    .leftJoin(attendance, eq(attendance.registrationId, registrations.id))
    .orderBy(asc(events.sortOrder), asc(registrations.confirmedAt));

  const filtered = rows.filter((r) => {
    if (eventId !== "ALL" && r.eventId !== eventId) return false;
    if (attendanceFilter === "CHECKED_IN") return r.status === "CONFIRMED" && Boolean(r.checkedInAt);
    if (attendanceFilter === "NOT_CHECKED_IN") return r.status === "CONFIRMED" && !r.checkedInAt;
    if (attendanceFilter === "CANCELLED") return r.status === "CANCELLED";
    return true;
  });

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet("Participants Roster");
  ws.columns = [
    { header: "Pass Code", key: "code", width: 16 },
    { header: "Activity", key: "activity", width: 28 },
    { header: "Student Name", key: "name", width: 26 },
    { header: "Institution", key: "institution", width: 30 },
    { header: "Department", key: "department", width: 18 },
    { header: "Year", key: "year", width: 14 },
    { header: "Status", key: "status", width: 14 },
    { header: "Checked In (IST)", key: "checkedIn", width: 24 },
  ];

  for (const r of filtered) {
    ws.addRow({
      code: sanitizeCell(r.registrationCode),
      activity: sanitizeCell(r.eventTitle),
      name: sanitizeCell(r.name),
      institution: sanitizeCell(r.institution || "-"),
      department: sanitizeCell(r.department || "-"),
      year: sanitizeCell(r.year || "-"),
      status: sanitizeCell(r.status),
      checkedIn: r.checkedInAt ? formatISTDateTime(r.checkedInAt) : "No",
    });
  }

  await logAudit({
    actorId: actor.user.id,
    action: "ROSTER_EXPORTED",
    targetType: "participants_roster",
    targetId: eventId,
    metadata: { attendanceFilter, rowCount: filtered.length, format: "xlsx" },
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="BuddyConnect_Participants_Roster.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
