import { NextRequest, NextResponse } from "next/server";
import { fail, handleApiError } from "@/lib/api-utils";
import { requireSessionOrRateLimit } from "@/lib/any-session";
import { autocompletePlaces } from "@/lib/google-places";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await requireSessionOrRateLimit(req);
    const input = req.nextUrl.searchParams.get("input")?.trim() ?? "";
    const sessionToken = req.nextUrl.searchParams.get("sessionToken")?.trim() ?? "";
    if (!input || !sessionToken) return fail("Missing input or sessionToken");
    if (input.length < 2) return NextResponse.json({ predictions: [] });

    const predictions = await autocompletePlaces(input, sessionToken);
    return NextResponse.json({ predictions });
  } catch (err) {
    return handleApiError(err);
  }
}
