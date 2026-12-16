import { NextRequest } from "next/server";
import { serveParticipantsExport } from "@/lib/export-xlsx";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  const scopedRequest = new NextRequest(request.url, request);
  scopedRequest.nextUrl.searchParams.set("eventId", eventId);
  return await serveParticipantsExport(scopedRequest, ["ADMIN"]);
}
