import crypto from "crypto";
import bcrypt from "bcryptjs";

// Doctor phone verification uses Twilio Verify (lib/sms.ts), which owns code
// generation/expiry/attempts itself. The guest email-OTP flow (lib/rx-share.ts)
// has no equivalent managed service, so it uses the OTP helpers below.

export const EMAIL_TOKEN_EXPIRY_HOURS = 24;
export const EMAIL_RESEND_COOLDOWN_SECONDS = 60;

export const OTP_EXPIRY_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export function generateEmailToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(code: string): Promise<string> {
  return bcrypt.hash(code, 10);
}

export function verifyOtp(code: string, hash: string): Promise<boolean> {
  return bcrypt.compare(code, hash);
}

export function isValidPhoneFormat(phone: string): boolean {
  // E.164-ish: optional +, 8-15 digits
  return /^\+?[1-9]\d{7,14}$/.test(phone);
}

export function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
