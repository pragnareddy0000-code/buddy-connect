import { NextRequest } from "next/server";
import { serveRegisteredUsersExport } from "@/lib/export-xlsx";

export async function GET(request: NextRequest) {
  return await serveRegisteredUsersExport(request, ["ADMIN"]);
}
