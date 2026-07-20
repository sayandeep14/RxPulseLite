import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const COOKIE_NAME = "rxpulse_shared_guest";
const SESSION_HOURS = 1;

type SharedGuestPayload = { type: "shared_guest"; shareId: number; token: string };

export async function setSharedGuestSessionCookie(shareId: number, token: string) {
  const store = await cookies();
  const signed = jwt.sign({ type: "shared_guest", shareId, token } as SharedGuestPayload, JWT_SECRET, {
    expiresIn: `${SESSION_HOURS}h`,
  });
  store.set(COOKIE_NAME, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/api/rx/shared/${token}`,
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function getSharedGuestShareId(token: string): Promise<number | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    const payload = jwt.verify(raw, JWT_SECRET) as SharedGuestPayload;
    if (payload.type !== "shared_guest" || payload.token !== token) return null;
    return payload.shareId;
  } catch {
    return null;
  }
}
