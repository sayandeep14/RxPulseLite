import { sql } from "@/lib/db";

// Returns true if `key` is still under `limit` requests within the trailing `windowMinutes`,
// and records this request. Returns false (caller should reject) once the limit is hit.
// Also opportunistically prunes this key's events older than the window so the table doesn't
// grow unbounded under sustained traffic.
export async function checkRateLimit(key: string, limit: number, windowMinutes: number): Promise<boolean> {
  const windowStart = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString();

  const recent = await sql`
    SELECT count(*)::int AS n FROM rate_limit_events WHERE key = ${key} AND created_at > ${windowStart}
  `;
  if (recent[0].n >= limit) return false;

  await sql`INSERT INTO rate_limit_events (key) VALUES (${key})`;
  await sql`DELETE FROM rate_limit_events WHERE key = ${key} AND created_at <= ${windowStart}`;
  return true;
}

export function clientIp(req: Request): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}
