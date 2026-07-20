import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, PATIENT_ACCOUNT_SAFE_FIELDS } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { isValidEmailFormat } from "@/lib/verification";
import { computeAge } from "@/lib/date";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const patients = q
      ? await sql`
          SELECT ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)} FROM patient_accounts
          WHERE name ILIKE ${"%" + q + "%"} OR email ILIKE ${"%" + q + "%"}
          ORDER BY created_at DESC
        `
      : await sql`SELECT ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)} FROM patient_accounts ORDER BY created_at DESC`;
    return NextResponse.json({ patients });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { email, password, name, dateOfBirth, gender } = await req.json();
    if (!email || !password || !name) return fail("Missing required fields");
    if (!isValidEmailFormat(email)) return fail("Enter a valid email address");
    if (String(password).length < 6) return fail("Password must be at least 6 characters");

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await sql`SELECT id FROM patient_accounts WHERE email = ${normalizedEmail}`;
    if (existing.length > 0) return fail("A patient with this email already exists");

    const passwordHash = await bcrypt.hash(password, 10);
    const age = dateOfBirth ? computeAge(dateOfBirth) : null;
    const rows = await sql`
      INSERT INTO patient_accounts (email, password_hash, name, age, gender, date_of_birth)
      VALUES (${normalizedEmail}, ${passwordHash}, ${name}, ${age}, ${gender || null}, ${dateOfBirth || null})
      RETURNING ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)}
    `;
    return NextResponse.json({ patient: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
