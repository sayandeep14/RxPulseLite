import { sendEmail } from "@/lib/email";

// Builds a plain-language list of what changed, comparing only the fields the admin actually
// submitted (not ones left untouched) against their prior values.
export function diffFields<T extends Record<string, unknown>>(
  before: T,
  submitted: Partial<Record<keyof T, unknown>>,
  labels: Partial<Record<keyof T, string>>
): { field: string; newValue: string }[] {
  const changes: { field: string; newValue: string }[] = [];
  for (const key of Object.keys(submitted) as (keyof T)[]) {
    const newVal = submitted[key];
    if (newVal === undefined || newVal === null || newVal === "") continue;
    const beforeVal = before[key];
    const normalizedBefore = beforeVal === null || beforeVal === undefined ? "" : String(beforeVal);
    const normalizedNew = String(newVal);
    if (normalizedBefore !== normalizedNew) {
      changes.push({ field: labels[key] ?? String(key), newValue: normalizedNew });
    }
  }
  return changes;
}

export async function notifyAccountUpdate(params: {
  email: string;
  name: string;
  changes: { field: string; newValue: string }[];
}): Promise<void> {
  if (params.changes.length === 0) return;
  const rows = params.changes
    .map((c) => `<li><strong>${c.field}:</strong> ${c.newValue}</li>`)
    .join("");
  await sendEmail(
    params.email,
    "Your RxPulse profile was updated by an administrator",
    `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #0f766e;">Your profile was updated</h2>
      <p>Hi ${params.name},</p>
      <p>An administrator updated the following on your RxPulse account:</p>
      <ul style="color: #334155;">${rows}</ul>
      <p style="color: #64748b; font-size: 13px;">If you weren't expecting this change, please contact support.</p>
    </div>`
  );
}
