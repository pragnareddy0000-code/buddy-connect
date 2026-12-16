import { NextRequest } from "next/server";
import { serveParticipantsExport } from "@/lib/export-xlsx";

export async function GET(request: NextRequest) {
  return await serveParticipantsExport(request, [
    "ADMIN",
    "FACULTY_COORDINATOR",
    "STUDENT_COORDINATOR",
  ]);
}
