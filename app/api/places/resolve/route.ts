import { NextRequest, NextResponse } from "next/server";
import { fail, handleApiError } from "@/lib/api-utils";
import { requireSessionOrRateLimit } from "@/lib/any-session";
import { resolvePlace } from "@/lib/google-places";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await requireSessionOrRateLimit(req);
    const placeId = req.nextUrl.searchParams.get("placeId")?.trim() ?? "";
    const sessionToken = req.nextUrl.searchParams.get("sessionToken")?.trim() ?? "";
    if (!placeId || !sessionToken) return fail("Missing placeId or sessionToken");

    const place = await resolvePlace(placeId, sessionToken);
    return NextResponse.json({ place });
  } catch (err) {
    return handleApiError(err);
  }
}
