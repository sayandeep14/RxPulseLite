import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, DOCTOR_SAFE_FIELDS } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { generateUsername } from "@/lib/username";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const doctors = q
      ? await sql`
          SELECT ${sql.unsafe(DOCTOR_SAFE_FIELDS)} FROM doctors
          WHERE name ILIKE ${"%" + q + "%"} OR email ILIKE ${"%" + q + "%"} OR specialty ILIKE ${"%" + q + "%"}
          ORDER BY created_at DESC
        `
      : await sql`SELECT ${sql.unsafe(DOCTOR_SAFE_FIELDS)} FROM doctors ORDER BY created_at DESC`;
    return NextResponse.json({ doctors });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { email, password, pin, name, specialty } = await req.json();
    if (!email || !password || !pin || !name) return fail("Missing required fields");
    if (String(pin).length !== 4) return fail("PIN must be exactly 4 digits");
    if (String(password).length < 6) return fail("Password must be at least 6 characters");

    const existing = await sql`SELECT id FROM doctors WHERE email = ${email}`;
    if (existing.length > 0) return fail("A doctor with this email already exists");

    const passwordHash = await bcrypt.hash(password, 10);
    const pinHash = await bcrypt.hash(String(pin), 10);

    for (let attempt = 0; attempt < 5; attempt++) {
      const username = generateUsername(name) + (attempt > 0 ? String(Math.floor(Math.random() * 100)) : "");
      try {
        const rows = await sql`
          INSERT INTO doctors (email, password_hash, pin_hash, name, specialty, username)
          VALUES (${email}, ${passwordHash}, ${pinHash}, ${name}, ${specialty || "General Medicine"}, ${username})
          RETURNING ${sql.unsafe(DOCTOR_SAFE_FIELDS)}
        `;
        return NextResponse.json({ doctor: rows[0] });
      } catch (err) {
        const isUniqueViolation = err instanceof Error && "code" in err && (err as { code: string }).code === "23505";
        if (isUniqueViolation && attempt < 4) continue;
        throw err;
      }
    }
    return fail("Could not create doctor, please try again");
  } catch (err) {
    return handleApiError(err);
  }
}
