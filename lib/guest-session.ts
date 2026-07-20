import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const COOKIE_NAME = "rxpulse_guest";
const GUEST_SESSION_HOURS = 1;

type GuestPayload = { type: "guest"; prescriptionId: number; token: string };

export async function setGuestSessionCookie(prescriptionId: number, token: string) {
  const store = await cookies();
  const signed = jwt.sign({ type: "guest", prescriptionId, token } as GuestPayload, JWT_SECRET, {
    expiresIn: `${GUEST_SESSION_HOURS}h`,
  });
  store.set(COOKIE_NAME, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    // Must cover every /api/rx/[token]/* route the guest page calls (verify-otp sets it,
    // view reads it) — NOT the /rx/[token] frontend page path, which never sends cookies to the API.
    path: `/api/rx/${token}`,
    maxAge: GUEST_SESSION_HOURS * 60 * 60,
  });
}

// Returns the verified prescriptionId if the guest cookie is valid for this specific token, else null.
export async function getGuestPrescriptionId(token: string): Promise<number | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    const payload = jwt.verify(raw, JWT_SECRET) as GuestPayload;
    if (payload.type !== "guest" || payload.token !== token) return null;
    return payload.prescriptionId;
  } catch {
    return null;
  }
}
