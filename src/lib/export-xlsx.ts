import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { db } from "@/db";
import {
  attendance,
  eventCoordinators,
  events,
  profiles,
  registrations,
  type ProfileRole,
} from "@/db/schema";
import {
  getAdminRegisteredUsers,
  type RegisteredUserRecord,
} from "@/db/queries/dashboard";
import {
  authorizeEventCoordinator,
  getAuthorizedActor,
} from "@/lib/auth/permissions";
import { logAudit } from "@/lib/audit";
import { formatISTDateTime } from "@/lib/date";
import {
  filterRegisteredUsers,
  type RegisteredUsersFilterOption,
} from "@/lib/registered-users-filter";
import { asc, eq, inArray } from "drizzle-orm";

/** Prefixes leading formula-like characters so Excel treats cell values safely as text. */
export function sanitizeExcelCell(val: string | null | undefined): string {
  if (!val) return "";
  const str = String(val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export interface ParticipantExportRow {
  registrationCode: string;
  eventTitle: string;
  name: string;
  email: string;
  phone: string | null;
  institution: string | null;
  department: string | null;
  year: string | null;
  status: string;
  checkedInAt: Date | string | null;
}

function styleHeaderRow(ws: ExcelJS.Worksheet) {
  const header = ws.getRow(1);
  header.font = { bold: true };
  header.commit();
}

export async function buildParticipantsRosterWorkbook(
  rows: ParticipantExportRow[],
  sheetTitle = "Participants Roster"
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet(sheetTitle);
  ws.columns = [
    { header: "Pass Code", key: "code", width: 16 },
    { header: "Activity", key: "activity", width: 28 },
    { header: "Student Name", key: "name", width: 26 },
    { header: "Email", key: "email", width: 30 },
    { header: "Phone Number", key: "phone", width: 18 },
    { header: "Institution", key: "institution", width: 30 },
    { header: "Department", key: "department", width: 18 },
    { header: "Year", key: "year", width: 14 },
    { header: "Status", key: "status", width: 14 },
    { header: "Checked In (IST)", key: "checkedIn", width: 24 },
  ];
  styleHeaderRow(ws);

  for (const r of rows) {
    ws.addRow({
      code: sanitizeExcelCell(r.registrationCode),
      activity: sanitizeExcelCell(r.eventTitle),
      name: sanitizeExcelCell(r.name),
      email: sanitizeExcelCell(r.email),
      phone: sanitizeExcelCell(r.phone || "-"),
      institution: sanitizeExcelCell(r.institution || "-"),
      department: sanitizeExcelCell(r.department || "-"),
      year: sanitizeExcelCell(r.year || "-"),
      status: sanitizeExcelCell(r.status),
      checkedIn: r.checkedInAt ? formatISTDateTime(r.checkedInAt) : "No",
    });
  }

  return await workbook.xlsx.writeBuffer();
}

export async function buildRegisteredUsersWorkbook(
  users: RegisteredUserRecord[]
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet("Registered Users");
  ws.columns = [
    { header: "S.No", key: "sno", width: 8 },
    { header: "Full Name", key: "name", width: 26 },
    { header: "Email", key: "email", width: 30 },
    { header: "Phone Number", key: "phone", width: 18 },
    { header: "Institution", key: "institution", width: 30 },
    { header: "Department", key: "department", width: 18 },
    { header: "Year of Study", key: "year", width: 14 },
    { header: "Profile Status", key: "profileStatus", width: 16 },
    { header: "Friend Name", key: "friendName", width: 26 },
    { header: "Friend Phone Number", key: "friendPhone", width: 18 },
    { header: "Friend Department", key: "friendDepartment", width: 18 },
    { header: "Friend Year of Study", key: "friendYear", width: 16 },
    { header: "Friend Roll Number", key: "friendRoll", width: 18 },
    { header: "Confirmed Activities Count", key: "activitiesCount", width: 22 },
    { header: "Registered Activities", key: "activitiesList", width: 38 },
    { header: "Joined (IST)", key: "joinedAt", width: 24 },
  ];
  styleHeaderRow(ws);

  users.forEach((u, index) => {
    const confirmedActivities = u.activities.filter(
      (a) => a.status === "CONFIRMED"
    );
    ws.addRow({
      sno: index + 1,
      name: sanitizeExcelCell(u.name),
      email: sanitizeExcelCell(u.email),
      phone: sanitizeExcelCell(u.phone || "-"),
      institution: sanitizeExcelCell(u.institution || "-"),
      department: sanitizeExcelCell(u.department || "-"),
      year: sanitizeExcelCell(u.year || "-"),
      profileStatus: u.profileCompleted ? "Complete" : "Incomplete",
      friendName: sanitizeExcelCell(u.friend?.friendName || "-"),
      friendPhone: sanitizeExcelCell(u.friend?.phone || "-"),
      friendDepartment: sanitizeExcelCell(u.friend?.department || "-"),
      friendYear: sanitizeExcelCell(u.friend?.year || "-"),
      friendRoll: sanitizeExcelCell(u.friend?.rollOrEmail || "-"),
      activitiesCount: confirmedActivities.length,
      activitiesList:
        confirmedActivities.length > 0
          ? sanitizeExcelCell(
              confirmedActivities.map((a) => a.eventTitle).join(", ")
            )
          : "None",
      joinedAt: formatISTDateTime(u.createdAt),
    });
  });

  return await workbook.xlsx.writeBuffer();
}

export function xlsxDownloadResponse(
  buffer: ArrayBuffer,
  filename: string
): NextResponse {
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function serveRegisteredUsersExport(
  request: NextRequest,
  allowedRoles: ProfileRole[]
): Promise<NextResponse> {
  const actor = await getAuthorizedActor(allowedRoles);
  if (!actor) {
    return NextResponse.json(
      { error: "Authorization required to export registered users." },
      { status: 403 }
    );
  }

  const query = request.nextUrl.searchParams.get("q") || "";
  const filter = (request.nextUrl.searchParams.get("filter") ||
    "ALL") as RegisteredUsersFilterOption;

  const users = await getAdminRegisteredUsers();
  const filtered = filterRegisteredUsers(users, query, filter);

  const buffer = await buildRegisteredUsersWorkbook(filtered);

  await logAudit({
    actorId: actor.user.id,
    action: "REGISTERED_USERS_EXPORTED",
    targetType: "registered_users",
    targetId: filter,
    metadata: { query, filter, rowCount: filtered.length, format: "xlsx" },
  });

  return xlsxDownloadResponse(buffer, "BuddyConnect_Registered_Users.xlsx");
}

export async function serveParticipantsExport(
  request: NextRequest,
  allowedRoles: ProfileRole[]
): Promise<NextResponse> {
  const actor = await getAuthorizedActor(allowedRoles);
  if (!actor) {
    return NextResponse.json(
      { error: "Authorization required to export participants." },
      { status: 403 }
    );
  }

  const requestedEventId = request.nextUrl.searchParams.get("eventId") || "ALL";
  const attendanceFilter =
    request.nextUrl.searchParams.get("attendance") || "ALL";
  const isAdmin = actor.user.role === "ADMIN";

  let scopedEventIds: string[] | null = null;
  let singleEventTitle: string | null = null;

  if (requestedEventId !== "ALL") {
    if (!isAdmin) {
      const authz = await authorizeEventCoordinator(requestedEventId);
      if (!authz) {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to this activity." },
          { status: 403 }
        );
      }
    }
    const [ev] = await db
      .select({ id: events.id, title: events.title })
      .from(events)
      .where(eq(events.id, requestedEventId))
      .limit(1);
    if (!ev) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    scopedEventIds = [ev.id];
    singleEventTitle = ev.title;
  } else if (!isAdmin) {
    const assignments = await db
      .select({ eventId: eventCoordinators.eventId })
      .from(eventCoordinators)
      .where(eq(eventCoordinators.userId, actor.user.id));
    scopedEventIds = Array.from(new Set(assignments.map((a) => a.eventId)));
  }

  const rows: ParticipantExportRow[] =
    scopedEventIds !== null && scopedEventIds.length === 0
      ? []
      : await (async () => {
          const baseQuery = db
            .select({
              registrationCode: registrations.registrationCode,
              eventId: events.id,
              eventTitle: events.title,
              status: registrations.status,
              name: profiles.name,
              email: profiles.email,
              phone: profiles.phone,
              institution: profiles.institution,
              department: profiles.department,
              year: profiles.year,
              checkedInAt: attendance.checkedInAt,
            })
            .from(registrations)
            .innerJoin(events, eq(registrations.eventId, events.id))
            .innerJoin(profiles, eq(registrations.participantId, profiles.id))
            .leftJoin(
              attendance,
              eq(attendance.registrationId, registrations.id)
            )
            .where(
              scopedEventIds
                ? inArray(registrations.eventId, scopedEventIds)
                : undefined
            )
            .orderBy(asc(events.sortOrder), asc(registrations.confirmedAt));

          const fetched = await baseQuery;
          return fetched.filter((r) => {
            if (attendanceFilter === "CHECKED_IN") {
              return r.status === "CONFIRMED" && Boolean(r.checkedInAt);
            }
            if (attendanceFilter === "NOT_CHECKED_IN") {
              return r.status === "CONFIRMED" && !r.checkedInAt;
            }
            if (attendanceFilter === "CANCELLED") {
              return r.status === "CANCELLED";
            }
            return true;
          });
        })();

  const buffer = await buildParticipantsRosterWorkbook(
    rows,
    singleEventTitle ? "Activity Roster" : "Participants Roster"
  );

  await logAudit({
    actorId: actor.user.id,
    action: "ROSTER_EXPORTED",
    targetType: "participants_roster",
    targetId: requestedEventId,
    metadata: {
      attendanceFilter,
      rowCount: rows.length,
      role: actor.user.role,
      format: "xlsx",
    },
  });

  const filename = singleEventTitle
    ? `BuddyConnect_${singleEventTitle.replace(/[^a-zA-Z0-9]+/g, "_")}_Roster.xlsx`
    : "BuddyConnect_Participants_Roster.xlsx";

  return xlsxDownloadResponse(buffer, filename);
}
