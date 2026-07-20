import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

export const sql = neon(process.env.DATABASE_URL);

// Columns safe to return to the client — deliberately excludes password_hash/pin_hash.
// Reused anywhere a full Doctor object is sent to the browser (API responses, RSC props).
export const DOCTOR_SAFE_FIELDS = `
  id, email, name, specialty, preferred_provider, preferred_model, username, username_changed_at,
  bio, designation, skills, languages, license_number, avatar_url,
  phone, phone_verified, contact_email, contact_email_verified, clinic_address, country, city, is_active, is_approved,
  latitude, longitude, timezone
`;

// Public doctor-directory fields — deliberately excludes login email, personal phone,
// and preferred AI provider/model (irrelevant and none of a patient's business).
export const DOCTOR_PUBLIC_FIELDS = `
  id, name, specialty, designation, bio, skills, languages, license_number, avatar_url, clinic_address,
  country, city, latitude, longitude, timezone
`;

// Columns safe to return to the client — excludes password_hash. date_of_birth is cast to
// text so it round-trips as a plain "YYYY-MM-DD" string instead of a JS Date object, which
// would otherwise shift by a day when serialized in timezones ahead of UTC.
export const PATIENT_ACCOUNT_SAFE_FIELDS = `
  id, email, name, phone, age, gender, date_of_birth::text AS date_of_birth,
  blood_group, allergies, current_medications, country, city, is_active, is_approved, latitude, longitude
`;

// text-embedding-3-small produces 1536-dimensional vectors.
export const EMBEDDING_DIMENSIONS = 1536;

let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS doctors (
          id SERIAL PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          pin_hash TEXT NOT NULL,
          name TEXT NOT NULL,
          specialty TEXT NOT NULL DEFAULT 'General Medicine',
          preferred_provider TEXT NOT NULL DEFAULT 'anthropic',
          preferred_model TEXT NOT NULL DEFAULT 'claude-sonnet-5',
          username TEXT UNIQUE,
          username_changed_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS preferred_provider TEXT NOT NULL DEFAULT 'anthropic'`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS preferred_model TEXT NOT NULL DEFAULT 'claude-sonnet-5'`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS username TEXT`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS username_changed_at TIMESTAMPTZ`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS doctors_username_unique ON doctors (username) WHERE username IS NOT NULL`;

      // LinkedIn-style profile fields
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS bio TEXT`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS designation TEXT`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]'`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS languages JSONB NOT NULL DEFAULT '[]'`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS license_number TEXT`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS avatar_url TEXT`;

      // Contacts + verification
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS phone TEXT`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN NOT NULL DEFAULT false`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS contact_email TEXT`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS contact_email_verified BOOLEAN NOT NULL DEFAULT false`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS clinic_address TEXT`;
      // Practice geography — used both for patients filtering the directory by location and
      // as AI context (local disease prevalence, drug brand names/availability differ by region).
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS country TEXT`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS city TEXT`;
      // Populated via Google Places (see lib/google-places.ts) when the doctor picks their
      // location from the autocomplete field — enables real distance-based "near me" sorting
      // in the patient directory instead of exact city/country string matching.
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION`;
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS timezone TEXT`;
      // Admin-managed: deactivated doctors can't log in and drop out of the patient
      // directory, but everything they created stays intact (reversible).
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true`;
      // Distinct from is_active: a new signup can log in and browse (is_active) but be
      // blocked from any action that mutates data or spends money (AI calls, SMS/email) until
      // an admin approves them — see requireApprovedSession() in lib/session.ts. New accounts
      // start unapproved when KEEP_DISABLED_BY_DEFAULT=true (set explicitly at registration
      // time, not via this column default, so the default here only matters for admin-created
      // doctors and any row inserted before this guardrail existed).
      await sql`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT true`;

      await sql`
        CREATE TABLE IF NOT EXISTS doctor_education (
          id SERIAL PRIMARY KEY,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          degree TEXT NOT NULL,
          institution TEXT NOT NULL,
          start_year INTEGER,
          end_year INTEGER,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS doctor_experience (
          id SERIAL PRIMARY KEY,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          role TEXT NOT NULL,
          organization TEXT NOT NULL,
          start_date TEXT,
          end_date TEXT,
          is_current BOOLEAN NOT NULL DEFAULT false,
          description TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS email_verifications (
          id SERIAL PRIMARY KEY,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          email TEXT NOT NULL,
          token TEXT UNIQUE NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS patients (
          id SERIAL PRIMARY KEY,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          age INTEGER,
          gender TEXT,
          notes TEXT,
          phone TEXT,
          email TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS phone TEXT`;
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS email TEXT`;

      await sql`
        CREATE TABLE IF NOT EXISTS patient_accounts (
          id SERIAL PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          name TEXT NOT NULL,
          phone TEXT,
          age INTEGER,
          gender TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      // Clinical profile, collected at registration (DOB/gender) or later in settings
      // (blood group/allergies/medications) — fed into every AI consultation for this patient.
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS date_of_birth DATE`;
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS blood_group TEXT`;
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS allergies JSONB NOT NULL DEFAULT '[]'`;
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS current_medications JSONB NOT NULL DEFAULT '[]'`;
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS country TEXT`;
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS city TEXT`;
      // Populated via Google Places when the patient picks their location from the
      // autocomplete field — used to rank the doctor directory by actual distance.
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION`;
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION`;
      // Admin-managed: deactivated patients can't log in; all their consultations and
      // prescriptions stay intact (reversible).
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true`;
      // See doctors.is_approved above — same "can log in and browse, but can't act yet"
      // guardrail, applied to patient accounts.
      await sql`ALTER TABLE patient_accounts ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT true`;

      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS patient_account_id INTEGER REFERENCES patient_accounts(id) ON DELETE SET NULL`;
      // Mirrors the same clinical profile fields onto the doctor-owned patient record so
      // buildPatientContext can read them without an extra join; synced from patient_accounts
      // whenever a patient books through their own account (see appointments booking route).
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS date_of_birth DATE`;
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS blood_group TEXT`;
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS allergies JSONB NOT NULL DEFAULT '[]'`;
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS current_medications JSONB NOT NULL DEFAULT '[]'`;
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS country TEXT`;
      await sql`ALTER TABLE patients ADD COLUMN IF NOT EXISTS city TEXT`;

      await sql`
        CREATE TABLE IF NOT EXISTS consultations (
          id SERIAL PRIMARY KEY,
          patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          messages JSONB NOT NULL DEFAULT '[]',
          status TEXT NOT NULL DEFAULT 'in_progress',
          assessment JSONB,
          ai_provider TEXT,
          ai_model TEXT,
          initiated_by TEXT NOT NULL DEFAULT 'doctor',
          appointment_status TEXT,
          preferred_time TEXT,
          patient_account_id INTEGER REFERENCES patient_accounts(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS ai_provider TEXT`;
      await sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS ai_model TEXT`;
      await sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS initiated_by TEXT NOT NULL DEFAULT 'doctor'`;
      await sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS appointment_status TEXT`;
      await sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS preferred_time TEXT`;
      await sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS patient_account_id INTEGER REFERENCES patient_accounts(id) ON DELETE SET NULL`;
      await sql`
        CREATE TABLE IF NOT EXISTS prescriptions (
          id SERIAL PRIMARY KEY,
          consultation_id INTEGER NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
          patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          diagnosis TEXT NOT NULL,
          medicines JSONB NOT NULL,
          tests JSONB NOT NULL DEFAULT '[]',
          advice TEXT,
          esign_name TEXT NOT NULL,
          share_token TEXT UNIQUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`ALTER TABLE prescriptions ADD COLUMN IF NOT EXISTS share_token TEXT`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS prescriptions_share_token_unique ON prescriptions (share_token) WHERE share_token IS NOT NULL`;

      await sql`
        CREATE TABLE IF NOT EXISTS guest_email_otps (
          id SERIAL PRIMARY KEY,
          prescription_id INTEGER NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
          email TEXT NOT NULL,
          code_hash TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS home_remedy_chats (
          id SERIAL PRIMARY KEY,
          patient_account_id INTEGER NOT NULL REFERENCES patient_accounts(id) ON DELETE CASCADE,
          messages JSONB NOT NULL DEFAULT '[]',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Per-patient clinical knowledge base — one row per signed consultation, embedded for
      // semantic retrieval. Scoped by patient_account_id so it's unified across every doctor
      // the patient has seen (by design — see product decision in conversation history);
      // patient_id/doctor_id are kept as provenance and as the fallback scope for patients
      // a doctor added manually with no linked login account.
      await sql`CREATE EXTENSION IF NOT EXISTS vector`;
      await sql`
        CREATE TABLE IF NOT EXISTS patient_knowledge_base (
          id SERIAL PRIMARY KEY,
          patient_account_id INTEGER REFERENCES patient_accounts(id) ON DELETE CASCADE,
          patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
          doctor_id INTEGER REFERENCES doctors(id) ON DELETE CASCADE,
          consultation_id INTEGER REFERENCES consultations(id) ON DELETE CASCADE,
          summary TEXT NOT NULL,
          embedding vector(${sql.unsafe(String(EMBEDDING_DIMENSIONS))}),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // A doctor with access to a consultation (the primary consultations.doctor_id, or an
      // accepted referral below) refers it to another doctor for a second opinion. Mirrors the
      // patient-appointment accept/decline pattern for a consistent UX. Once accepted, the
      // referred doctor has full access to the case (chat, Check, co-signing the prescription).
      await sql`
        CREATE TABLE IF NOT EXISTS consultation_referrals (
          id SERIAL PRIMARY KEY,
          consultation_id INTEGER NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
          referred_doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          referred_by_doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          note TEXT,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          responded_at TIMESTAMPTZ
        )
      `;

      // A second (or third...) doctor with case access signing off on an already-signed
      // prescription — an endorsement/amendment, not a competing prescription. The original
      // prescription row (diagnosis/medicines/advice) stays the primary signer's record.
      await sql`
        CREATE TABLE IF NOT EXISTS prescription_cosigns (
          id SERIAL PRIMARY KEY,
          prescription_id INTEGER NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          esign_name TEXT NOT NULL,
          note TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // A prescription explicitly shared with an arbitrary email address (by the doctor or the
      // patient) — distinct from prescriptions.share_token, which is the patient's own
      // always-on QR/verify link. Access here is gated on proving control of shared_email
      // specifically, not the patient's registered contact info.
      await sql`
        CREATE TABLE IF NOT EXISTS prescription_shares (
          id SERIAL PRIMARY KEY,
          prescription_id INTEGER NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
          shared_email TEXT NOT NULL,
          shared_by_type TEXT NOT NULL,
          shared_by_doctor_id INTEGER REFERENCES doctors(id) ON DELETE SET NULL,
          shared_by_patient_account_id INTEGER REFERENCES patient_accounts(id) ON DELETE SET NULL,
          token TEXT UNIQUE NOT NULL,
          revoked_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS prescription_share_otps (
          id SERIAL PRIMARY KEY,
          share_id INTEGER NOT NULL REFERENCES prescription_shares(id) ON DELETE CASCADE,
          code_hash TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Sliding-window rate limiting for endpoints that must accept unauthenticated calls
      // (e.g. the Places proxy during signup, before any session cookie exists). One row per
      // request; a key's recent rows are counted, and old rows are opportunistically pruned.
      await sql`
        CREATE TABLE IF NOT EXISTS rate_limit_events (
          id SERIAL PRIMARY KEY,
          key TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS rate_limit_events_key_idx ON rate_limit_events (key, created_at)`;

      // Shared (not per-doctor) cache of AI-suggested branded equivalents for a generic
      // medicine name — the brand data itself is the same for every doctor; only the display
      // order differs, via doctor_brand_priorities below. generic_name is stored normalized
      // (lowercase, trimmed) so lookups hit the cache regardless of how a doctor typed it.
      await sql`
        CREATE TABLE IF NOT EXISTS medicine_brand_cache (
          id SERIAL PRIMARY KEY,
          generic_name TEXT UNIQUE NOT NULL,
          drug_class TEXT NOT NULL DEFAULT 'Other',
          brands JSONB NOT NULL DEFAULT '[]',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Canonicalizes the many ways a manufacturer's name shows up ("GSK", "GSK/Haleon",
      // "GlaxoSmithKline") into one identity, so priority matching can be an exact ID
      // comparison instead of fuzzy text matching. Every canonical always has at least one
      // alias — itself — inserted at creation time; see lib/manufacturer-canon.ts.
      await sql`
        CREATE TABLE IF NOT EXISTS manufacturer_canonical (
          id SERIAL PRIMARY KEY,
          canonical_name TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS manufacturer_aliases (
          id SERIAL PRIMARY KEY,
          canonical_id INTEGER NOT NULL REFERENCES manufacturer_canonical(id) ON DELETE CASCADE,
          alias_normalized TEXT UNIQUE NOT NULL,
          alias_display TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS manufacturer_aliases_canonical_idx ON manufacturer_aliases (canonical_id)`;

      // A doctor's manufacturer-priority ranking, used to sort the brand list shown in the
      // "More" popup. drug_class = '' is the common/default list, checked only when no
      // class-specific list exists for the generic's classified drug_class. manufacturer is
      // kept as the doctor's own typed text (for display); canonical_manufacturer_id is what
      // matching actually uses.
      await sql`
        CREATE TABLE IF NOT EXISTS doctor_brand_priorities (
          id SERIAL PRIMARY KEY,
          doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
          drug_class TEXT NOT NULL DEFAULT '',
          manufacturer TEXT NOT NULL,
          priority INTEGER NOT NULL,
          UNIQUE (doctor_id, drug_class, manufacturer)
        )
      `;
      await sql`
        ALTER TABLE doctor_brand_priorities
        ADD COLUMN IF NOT EXISTS canonical_manufacturer_id INTEGER REFERENCES manufacturer_canonical(id) ON DELETE SET NULL
      `;
    })();
  }
  return schemaReady;
}
