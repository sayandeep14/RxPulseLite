# 🩺 RxPulse Lite

**An AI co-pilot for the doctor's desk — from "what's wrong with me?" to a signed, shareable prescription, in one guided conversation.**

**🔗 Live: [rxpulselite.vercel.app](https://rxpulselite.vercel.app/)**

RxPulse Lite sits between a patient's complaint and a doctor's pen. A patient describes what's
wrong, an AI asks the follow-up questions a good clinician would ask, and by the time the doctor
opens the case they're not staring at a blank chat — they're reviewing a structured assessment,
a suggested diagnosis, and a draft prescription, ready to edit and e-sign. **The AI never
prescribes anything on its own** — every suggestion is a starting point the doctor reviews,
edits, and is legally/professionally accountable for before it becomes real.

Built as a focused proof-of-concept (a handful of doctor accounts), but the clinical loop —
intake → assessment → review → e-sign → share — is fully real, not a mockup.

---

## ✨ What it actually does

### 🧠 AI-guided intake, not a form
A patient (or the doctor, on their behalf) describes a complaint in plain language. The AI keeps
asking targeted follow-up questions — the way a doctor would — until it's confident enough to
propose a diagnosis, a differential, and a suggested prescription. Doctors choose their AI
provider and "speed vs. depth" tier per consultation — **Claude, OpenAI, and Gemini** are all
supported, fast/balanced/deep, picked once in Settings and overridable per case.

### 💊 Prescriptions doctors actually trust
- **Never auto-saved** — every AI suggestion lands on a review screen first. The doctor edits
  freely, then **e-signs with a personal PIN** before anything becomes an official prescription.
- **Smart brand picker** — instead of typing a generic drug name, doctors get an AI-curated,
  cached list of real market brands, ranked by drug class first and doctor's own past choices
  second, with fuzzy manufacturer matching baked in.
- **Real PDFs, generated server-side** — a proper prescription document, not a browser print
  dialog, complete with the symptoms and history that justified the diagnosis.
- **QR-code sharing** — every prescription gets a shareable QR code linking to a one-time,
  OTP-verified public view, so a patient (or a pharmacist) can pull it up without ever logging
  into the app or seeing any other patient data.

### 🩻 A second opinion, one click away
Doctors can **refer a case to a colleague** for review or **co-sign a prescription** together —
built for the everyday reality that not every case is a solo call.

### 🧬 A memory across visits
Every patient's history — past consultations, diagnoses, prescriptions — is searchable and
semantically linked (via vector embeddings) so the AI can surface *relevant* prior context for a
new visit, not just a flat timeline. It's a shared knowledge base across the doctors on the
platform, not siloed per account.

### 📍 Find the right doctor nearby
Patients can discover doctors by specialty and **real distance**, not just a list — location data
is only ever requested once a patient is signed in, so anonymous visitors still see a clean,
privacy-respecting experience.

### 🛠️ A real back office
A dedicated admin panel to manage doctor and patient accounts — deactivate, delete, and audit —
with full clinical data visibility kept strictly view-only.

### 👤 A profile worth having
LinkedIn-style doctor profiles: bio, designation, verified license number, skills, languages,
education and work history, plus **phone and email verification** (Twilio + Resend) so a
patient can trust who they're talking to.

### 🎨 An interface that doesn't feel like a hospital form
A 3D, animated ECG-pulse landing scene (React Three Fiber) and smooth micro-interactions
(Framer Motion) — because clinical software doesn't have to look like 2009.

---

## 🧭 The doctor's journey

```
Patient describes symptoms
        │
        ▼
AI asks smart follow-up questions  ──►  builds structured case context
        │
        ▼
AI proposes diagnosis + draft prescription
        │
        ▼
Doctor reviews, edits, optionally loops in a colleague (referral / co-sign)
        │
        ▼
Doctor e-signs with their PIN  ──►  real PDF prescription generated
        │
        ▼
Patient gets a QR code → OTP-verified, self-expiring view of just their prescription
```

---

## 🏗️ Under the hood

| Layer | Choice |
|---|---|
| **Framework** | Next.js (App Router), fully modular — real pages per route, resource-based API routes |
| **Database** | Postgres via Neon (`@neondatabase/serverless`) — schema auto-provisions on first request, no migrations to run |
| **AI** | Claude, OpenAI, and Gemini via structured tool-use, with a curated fast/balanced/deep model catalog per provider |
| **Semantic memory** | pgvector + OpenAI embeddings for cross-visit patient context retrieval |
| **Auth** | Email + password (bcrypt) with JWT session cookies; 4-digit PIN for e-signing |
| **Verification** | Twilio Verify (phone OTP) + Resend (email magic link / OTP) |
| **PDFs** | Server-rendered via `@react-pdf/renderer` — no headless browser involved |
| **3D & motion** | React Three Fiber + Drei + postprocessing (bloom) for the hero scene; Framer Motion for UI |
| **Location** | Server-only Google Places proxy, session-gated, with haversine distance sorting |

---

## 🚀 Running it locally

1. `npm install`
2. Copy `.env.example` → `.env.local` and fill in:
   - `DATABASE_URL` — a Neon (or any Postgres) connection string
   - `JWT_SECRET` — any long random string
   - At least one of `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` (providers without
     a key just show as "not configured" in Settings — no code changes needed to add one later)
   - Optional: `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_VERIFY_SERVICE_SID` for phone
     OTP, and `RESEND_API_KEY` (+ `RESEND_FROM_EMAIL`) for email verification — everything else
     works fine without these
3. `npm run dev` → open http://localhost:3000

## ☁️ Deploying (this app is live on Vercel)

1. Push the repo to GitHub (or run `vercel` directly from the CLI)
2. Import the project in Vercel
3. Add `DATABASE_URL`, `JWT_SECRET`, and whichever AI provider key(s) you're using under
   Project Settings → Environment Variables
4. Deploy — the database schema provisions itself on first request, no separate migration step

**Try the live deployment:** **[rxpulselite.vercel.app](https://rxpulselite.vercel.app/)**

---

## ⚠️ A note on scope

RxPulse Lite is a **decision-support tool, not an autonomous diagnostician**. Every AI suggestion
is exactly that — a suggestion — and the interface is deliberately built to keep reminding the
doctor of that, right up until they review and e-sign. It's scoped as a focused proof-of-concept
today; a much larger roadmap (safety plumbing, telemedicine, education/training tools, a
professional social layer, and payments) is tracked separately for where this could go next.
