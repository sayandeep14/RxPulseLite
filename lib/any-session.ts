import { getSession } from "@/lib/session";
import { getPatientSession } from "@/lib/patient-session";
import { getAdminSession } from "@/lib/admin-session";
import { UnauthorizedError } from "@/lib/session";
import { RateLimitError } from "@/lib/api-utils";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

// Some endpoints (e.g. the Places proxy) are shared infrastructure used by doctor, patient,
// and admin UIs alike — gate on "any authenticated identity", not one specific session type.
export async function requireAnySession(): Promise<void> {
  const [doctor, patient, admin] = await Promise.all([getSession(), getPatientSession(), getAdminSession()]);
  if (!doctor && !patient && !admin) throw new UnauthorizedError();
}

// Same shared-infrastructure endpoints also need to work from the registration forms,
// before any session cookie exists. Logged-in callers pass through unrestricted (Google's own
// per-key quota is the backstop); anonymous callers are capped per-IP so the billed API can't
// be scraped for free geocoding.
const ANONYMOUS_LIMIT = 20;
const ANONYMOUS_WINDOW_MINUTES = 10;

export async function requireSessionOrRateLimit(req: Request): Promise<void> {
  const [doctor, patient, admin] = await Promise.all([getSession(), getPatientSession(), getAdminSession()]);
  if (doctor || patient || admin) return;

  const ok = await checkRateLimit(`places:${clientIp(req)}`, ANONYMOUS_LIMIT, ANONYMOUS_WINDOW_MINUTES);
  if (!ok) throw new RateLimitError();
}
