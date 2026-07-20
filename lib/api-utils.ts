import { NextResponse } from "next/server";
import { UnauthorizedError, ForbiddenError } from "@/lib/session";

export class RateLimitError extends Error {
  constructor(message = "Too many requests — please try again shortly.") {
    super(message);
  }
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof UnauthorizedError) return fail(err.message, 401);
  if (err instanceof ForbiddenError) return fail(err.message, 403);
  if (err instanceof RateLimitError) return fail(err.message, 429);
  console.error(err);
  // Never forward a raw internal error message to the client on an unexpected 500 — it can
  // contain DB constraint/column details or a third-party SDK's raw error text. The real
  // message is already logged above for debugging.
  return fail("Something went wrong. Please try again.", 500);
}
