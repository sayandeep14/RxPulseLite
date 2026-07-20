# RxPulse (POC)

An AI clinical decision-support tool for doctors: intake a patient's complaint, let the
assistant ask follow-up questions until confident, review/edit its suggested diagnosis and
prescription, then e-sign to finalize. Everything a doctor sees from the AI is a suggestion —
nothing is saved as a real prescription until they review and e-sign it.

This is a proof-of-concept scoped for a handful of doctors (4-5 accounts), not the full product
described in `doc.md`. Out of scope for now: imaging/pathology analysis, doctor-to-doctor
referrals, student practice cases, and the social feed.

## Stack

- Next.js (App Router), modular structure — real pages per route, resource-based API routes, and
  shared libs on both sides.
- Postgres (Neon) via `@neondatabase/serverless` — tables are created automatically on first
  request, no migration step needed.
- Multi-provider AI (Claude / OpenAI / Gemini) via structured tool-use for the clinical Q&A/assessment,
  with a curated 3-tier (fast/balanced/deep) model catalog per provider — see `lib/ai-models.ts`.
  Each doctor sets a default provider+model in Settings and can override it per consultation; the
  choice is pinned to that consultation so it stays consistent even if the default changes later.
- Auth: email + password (bcrypt) with a JWT session cookie. Each doctor also sets a 4-digit PIN
  used to e-sign prescriptions.
- 3D + motion: React Three Fiber + Drei + `@react-three/postprocessing` (bloom) power the ECG-pulse
  hero scene; framer-motion handles UI micro-animations.
- Profile: each doctor gets an auto-generated username at signup (editable later in Settings, once
  every 6 months — see `lib/username.ts`).
- Prescriptions render server-side as real PDFs via `@react-pdf/renderer` (`lib/pdf/PrescriptionPdf.tsx`,
  served from `/api/prescriptions/[id]/pdf`) — no headless browser, no print-to-PDF malformation.
- LinkedIn-style profile: bio, designation, license number, skills/languages (tag inputs), avatar
  (client-resized to a small base64 JPEG, no external storage needed), education & work experience
  (full CRUD, `doctor_education`/`doctor_experience` tables). Phone is OTP-verified via Twilio
  Verify (Twilio owns code generation/expiry/attempts); a secondary public email is verified via
  a Resend magic link consumed at `/verify-email`. See `lib/sms.ts`, `lib/email.ts`.
- Prescriptions show the presenting symptoms/history that led to the diagnosis (derived live from
  the linked consultation transcript — see `lib/consultation-summary.ts`), and carry a unique QR
  code (`prescriptions.share_token`) linking to a public, patient-facing view at `/rx/[token]`.
  A patient scans it, verifies with an OTP to their own phone (Twilio Verify) or email (Resend,
  custom OTP), and sees only that one prescription plus a cleaned chat transcript (no internal AI
  reasoning notes) for one hour — no other data, patients, or app access. The doctor's own verified
  phone/email also unlocks it, for QA. See `lib/rx-share.ts`, `lib/guest-session.ts`.

## Project layout

```
app/
  page.tsx                     public immersive landing (redirects logged-in doctors to /dashboard)
  login/                       Patient (coming-soon) + Doctor login, 3D backdrop
  (dashboard)/                 auth-gated shell (Navbar + PatientSidebar)
    dashboard/                 dashboard home  (/dashboard)
    patients/new, patients/[id]
    consultations/[id], consultations/[id]/review
    prescriptions/[id]
  api/                         resource routes: auth/*, patients, patients/[id],
                               patients/[id]/consultations, consultations/[id] (+/messages,/sign),
                               prescriptions/[id]
components/                    Navbar, PatientSidebar, ConsultationChat, AnswerComposer, ModelPicker,
                               AssessmentReviewForm, ESignPanel, PrescriptionDocument, PatientForm,
                               ui/Button, three/PulseScene, …
lib/                           db, session, username, ai/ (per-provider callers), ai-models (catalog),
                               pdf/PrescriptionPdf (react-pdf template), types, api-utils (server)
                               + api-client, ui (client)
```

> Note on Theatre.js: it was intentionally skipped. Its value is the visual studio editor for
> authoring scrubbed animation sequences; for the ECG/particle scene a hand-tuned `useFrame` loop is
> lighter and more reliable. R3F + Drei + postprocessing + framer-motion cover the immersive feel.

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL` — a Neon (or any Postgres) connection string.
   - `JWT_SECRET` — any long random string.
   - At least one of `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY`. Providers without
     a key simply show as "not configured" in Settings — no code changes needed to add one later.
   - Optional: `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_VERIFY_SERVICE_SID` for phone OTP
     (via Twilio Verify — Twilio handles code generation/expiry itself), and `RESEND_API_KEY`
     (+ `RESEND_FROM_EMAIL`) for the email verification link. Without these, "Send verification
     code/link" fails with a clear error — everything else in Settings still works.
3. `npm run dev` and open http://localhost:3000.

## Deploying to Vercel

1. Push this repo to GitHub (or run `vercel` from the CLI directly).
2. Import the project in Vercel.
3. In Project Settings → Environment Variables, add `DATABASE_URL`, `JWT_SECRET`, and whichever AI
   provider key(s) you're using.
4. Deploy. The database schema is created automatically the first time the API is hit — no
   separate migration step.

## Notes

- This is a decision-support tool, not an autonomous diagnostician — the UI repeatedly makes
  clear that the doctor must review and e-sign everything before it becomes a real prescription.
- Patient data is scoped per doctor account (a doctor only ever sees their own patients).
