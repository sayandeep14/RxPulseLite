import twilio from "twilio";

export function isSmsConfigured(): boolean {
  return !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_VERIFY_SERVICE_SID
  );
}

function verifyService() {
  const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  return client.verify.v2.services(process.env.TWILIO_VERIFY_SERVICE_SID as string);
}

export async function startPhoneVerification(phone: string): Promise<void> {
  if (!isSmsConfigured()) {
    throw new Error("SMS isn't configured on this server yet. Ask your admin to add Twilio Verify credentials.");
  }
  await verifyService().verifications.create({ to: phone, channel: "sms" });
}

export async function checkPhoneVerification(phone: string, code: string): Promise<boolean> {
  if (!isSmsConfigured()) {
    throw new Error("SMS isn't configured on this server yet. Ask your admin to add Twilio Verify credentials.");
  }
  const check = await verifyService().verificationChecks.create({ to: phone, code });
  return check.status === "approved";
}
