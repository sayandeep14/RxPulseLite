import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requireAdminSession } from "@/lib/admin-session";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireAdminSession();
    return NextResponse.json({ admin: { username: session.username } });
  } catch (err) {
    return handleApiError(err);
  }
}
