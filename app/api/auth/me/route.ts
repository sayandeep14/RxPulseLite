import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, DOCTOR_SAFE_FIELDS } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { isProviderConfigured } from "@/lib/ai";
import { DEFAULT_MODEL, isValidModel } from "@/lib/ai-models";
import { isValidUsernameFormat, usernameCooldownRemainingDays } from "@/lib/username";
import type { AiProvider } from "@/lib/types";

export const runtime = "nodejs";

const MAX_TAGS = 30;
const MAX_TAG_LENGTH = 50;
const MAX_AVATAR_BYTES = 400_000; // ~400KB, generous for a client-resized small avatar

function sanitizeTagList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const cleaned = value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0 && v.length <= MAX_TAG_LENGTH)
    .slice(0, MAX_TAGS);
  return cleaned;
}

export async function GET() {
  try {
    await ensureSchema();
    const session = await requireSession();
    const rows = await sql`SELECT ${sql.unsafe(DOCTOR_SAFE_FIELDS)} FROM doctors WHERE id = ${session.doctorId}`;
    if (rows.length === 0) return fail("Not found", 404);
    return NextResponse.json({ doctor: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const {
      specialty,
      preferred_provider,
      preferred_model,
      username,
      bio,
      designation,
      skills,
      languages,
      license_number,
      avatar_url,
      country,
      city,
      latitude,
      longitude,
      timezone,
    } = await req.json();

    let resolvedModel: string | null = null;
    if (preferred_provider) {
      const valid: AiProvider[] = ["anthropic", "openai", "gemini"];
      if (!valid.includes(preferred_provider)) return fail("Invalid provider");
      const provider = preferred_provider as AiProvider;
      if (!isProviderConfigured(provider)) {
        return fail(`That provider isn't configured on this server yet.`);
      }
      resolvedModel =
        preferred_model && isValidModel(provider, preferred_model)
          ? preferred_model
          : DEFAULT_MODEL[provider];
    } else if (preferred_model) {
      // model changed without provider changing: validate against the doctor's current provider
      const current = await sql`SELECT preferred_provider FROM doctors WHERE id = ${session.doctorId}`;
      const currentProvider = current[0].preferred_provider as AiProvider;
      if (!isValidModel(currentProvider, preferred_model)) return fail("Invalid model for that provider");
      resolvedModel = preferred_model;
    }

    let resolvedUsername: string | null = null;
    if (username) {
      const normalized = String(username).toLowerCase().trim();
      if (!isValidUsernameFormat(normalized)) {
        return fail("Username must be 3-20 characters: lowercase letters, numbers, and underscores only.");
      }
      const current = await sql`
        SELECT username, username_changed_at FROM doctors WHERE id = ${session.doctorId}
      `;
      const { username: currentUsername, username_changed_at } = current[0];

      if (normalized !== currentUsername) {
        const remainingDays = usernameCooldownRemainingDays(username_changed_at);
        if (remainingDays > 0) {
          return fail(
            `You can change your username again in ${remainingDays} day${remainingDays === 1 ? "" : "s"}.`
          );
        }
        const taken = await sql`
          SELECT id FROM doctors WHERE username = ${normalized} AND id != ${session.doctorId}
        `;
        if (taken.length > 0) return fail("That username is already taken.");
        resolvedUsername = normalized;
      }
    }

    let resolvedSkills: string[] | null = null;
    if (skills !== undefined) {
      resolvedSkills = sanitizeTagList(skills);
      if (resolvedSkills === null) return fail("Invalid skills list");
    }

    let resolvedLanguages: string[] | null = null;
    if (languages !== undefined) {
      resolvedLanguages = sanitizeTagList(languages);
      if (resolvedLanguages === null) return fail("Invalid languages list");
    }

    if (avatar_url && typeof avatar_url === "string" && avatar_url.length > MAX_AVATAR_BYTES) {
      return fail("That image is too large. Please use a smaller photo.");
    }

    const rows = await sql`
      UPDATE doctors SET
        specialty = COALESCE(${specialty || null}, specialty),
        preferred_provider = COALESCE(${preferred_provider || null}, preferred_provider),
        preferred_model = COALESCE(${resolvedModel}, preferred_model),
        username = COALESCE(${resolvedUsername}, username),
        username_changed_at = CASE WHEN ${resolvedUsername}::text IS NOT NULL THEN now() ELSE username_changed_at END,
        bio = CASE WHEN ${bio !== undefined} THEN ${bio || null} ELSE bio END,
        designation = CASE WHEN ${designation !== undefined} THEN ${designation || null} ELSE designation END,
        skills = COALESCE(${resolvedSkills ? JSON.stringify(resolvedSkills) : null}::jsonb, skills),
        languages = COALESCE(${resolvedLanguages ? JSON.stringify(resolvedLanguages) : null}::jsonb, languages),
        license_number = CASE WHEN ${license_number !== undefined} THEN ${license_number || null} ELSE license_number END,
        avatar_url = CASE WHEN ${avatar_url !== undefined} THEN ${avatar_url || null} ELSE avatar_url END,
        country = CASE WHEN ${country !== undefined} THEN ${country || null} ELSE country END,
        city = CASE WHEN ${city !== undefined} THEN ${city || null} ELSE city END,
        latitude = CASE WHEN ${latitude !== undefined} THEN ${latitude} ELSE latitude END,
        longitude = CASE WHEN ${longitude !== undefined} THEN ${longitude} ELSE longitude END,
        timezone = CASE WHEN ${timezone !== undefined} THEN ${timezone || null} ELSE timezone END
      WHERE id = ${session.doctorId}
      RETURNING ${sql.unsafe(DOCTOR_SAFE_FIELDS)}
    `;
    return NextResponse.json({ doctor: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
