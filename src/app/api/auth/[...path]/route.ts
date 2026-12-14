import { auth } from "@/lib/auth/server";
import type { NextRequest } from "next/server";

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, context: RouteContext) {
  return auth.handler().GET(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return auth.handler().POST(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return auth.handler().PUT(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return auth.handler().DELETE(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return auth.handler().PATCH(request, context);
}
