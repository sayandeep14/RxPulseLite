# RxPulse: Path to "Go-To" Platform (v2)

## Where we stand today

RxPulse has a real clinical core (AI intake, referrals/co-sign, e-signed prescriptions, branded-medicine picker, cross-doctor patient KB, location-aware discovery, home remedies, admin back office, English voice I/O) and a v1 roadmap (safety plumbing, communication, telemedicine, scale). This version folds in a second strategic push: **make training doctors fall in love with the app before they're doctors**, **build a professional community layer**, and **make the AI genuinely smarter and safer at triage** — plus a real payment model. New/changed items are marked **NEW**.

## Priority key

- **P0** — foundational or safety-critical; do before scaling usage
- **P1** — high value, near-term, builds directly on what exists
- **P2** — meaningfully bigger lift, do once the core loop is proven
- **P3** — reach/scale, worth doing once the platform has real usage

Effort: **S** (days), **M** (1-2 weeks), **L** (3-4 weeks), **XL** (a dedicated phase).

---

## Phase 1 — Safety, trust & triage plumbing (P0)

| # | Feature | Effort | Why now |
|---|---|---|---|
| 1 | **AI urgency triage** (normal/high/critical) **NEW** | M | When a patient submits a complaint, run a fast, cheap-tier classification *immediately* (before the full multi-turn intake even starts) and tag it normal/high/critical. Doctors' queues sort/highlight critical cases first. This is the intake-time counterpart to #2 below — triage happens the moment a patient writes in; red-flag escalation happens once the AI has actually reasoned through the case. |
| 2 | **Red-flag escalation UX** | S | `red_flags` already exists in the AI assessment but is just displayed inline. Make it impossible to miss: distinct banner, required acknowledgment before "Proceed" when non-empty. |
| 3 | **Notification system** (in-app + email) | M | Referral accepted, doctor replied, prescription ready, appointment confirmed, **critical-triage alert** — all need to actually reach someone, not wait to be noticed. |
| 4 | **Two-factor auth** (doctor/admin) | S-M | Prescribing power under a real license = disproportionate account-takeover risk. |
| 5 | **Doctor credential verification workflow** | M | `license_number` is captured but never verified. Admin approval gate before a doctor can sign prescriptions. |
| 6 | **Audit log / access trail** | M | Who viewed/edited what, when, from which role — expected of a clinical record system; hangs off the existing `hasConsultationAccess`/`getViewerRole` layer. |

## Phase 2 — Communication & clinical depth (P1)

| # | Feature | Effort | Why now |
|---|---|---|---|
| 7 | **Media/file attachments** | M | Lab reports, scans, photos on a consultation/message. Unlocks #8. |
| 8 | **Lab report AI interpretation** | L | Parse uploaded labs, extract flagged values, feed into the existing `patientContext` pipeline. |
| 9 | **Deep Quest Mode** **NEW** | S-M | A doctor-toggleable consultation mode where the AI is instructed to be far more skeptical of early closure: more exchanges, actively tries to rule *out* close differentials, doesn't set `ready=true` until confidence is genuinely high. Cheapest way to build this: reuse the existing cost-tiered `MODEL_CATALOG` (route Deep Quest to the doctor's "deep" model tier) plus a distinct system-prompt variant — no new infrastructure needed. Doubles as the default mode for Practice Mode (Phase 3) and Board of Doctors cases, where more probing is the *point*. |
| 10 | **Episode-aware patient knowledge base** **NEW** | M | Today's KB retrieval (pgvector, cross-doctor) is purely semantic-similarity based. Add explicit episode tracking: when a new consultation starts, check whether it's plausibly a *follow-up* of a recent one (same patient, similar complaint, within a doctor-tunable recency window) vs a genuinely new visit. Surface this as a confirm/deny prompt to the doctor ("this looks like a follow-up to the visit on [date] — same case?"), and once confirmed, thread prior-episode context (treatment given, response so far) directly into the AI's reasoning instead of just "similar past history." This is the single highest-leverage upgrade to clinical accuracy on this list — a real doctor doesn't treat a follow-up the same way as a fresh case, and right now the AI can't tell the difference either. |
| 11 | **Direct doctor-patient messaging** | M | Async thread outside full AI intake for quick follow-ups. |
| 12 | **Real scheduling/availability calendar** | M-L | Today captures a patient's *preferred* time, not a doctor's actual open slots. |
| 13 | **Deterministic drug interaction & allergy check** | M | Hard rule-based layer (e.g. RxNorm/openFDA) underneath the AI's soft prompt-based check. |
| 14 | **Follow-up / care-plan reminders** | M | Doctor sets "follow up in 2 weeks"; patient gets reminded; feeds naturally into #10's episode linking. |
| 15 | **Doctor ratings & reviews** **NEW** | S-M | Patient rates a doctor after a completed consultation (1-5 stars + optional comment); aggregate shown on the doctor's profile and directory listing. Rate-limited to one rating per completed consultation. |
| 16 | **Doctor directory filters** **NEW** | S-M | Specialty, location (already have distance sort), and — once they exist — rating and availability. Build the specialty/location filters now; add rating/price/availability filters as #15/#12/payments land. |
| 17 | **Prescription templates / quick-fill** | S | One-click starting point for a doctor's most common recurring prescriptions. |

## Phase 3 — Education & Training: the intern/med-student track **NEW, elevated pillar**

This is the "get them while they're students, keep them as doctors" bet, so it gets the deepest build-out on this list, not just one line item.

| # | Feature | Effort | Why this matters |
|---|---|---|---|
| 18 | **Simulated AI-patient case library** | L | Tiered by difficulty and tagged by specialty/presentation type (common complaints, classic zebra cases, red-flag recognition drills). Reuses the existing consultation engine end-to-end — a simulated case is just a consultation where the "patient" is an AI persona instead of a real patient record, isolated from `patients`/prescriptions tables entirely so there is zero risk of practice data leaking into real clinical records. |
| 19 | **Diagnostic scoring & feedback engine** | M | After each practice case: diagnostic accuracy vs the case's ground truth, question efficiency (how many questions to reach the right differential vs an ideal path), differential-diagnosis breadth, and red-flag catch rate. This is what makes it feel like a real training tool instead of a toy — concrete, specific feedback, not just "correct/incorrect." |
| 20 | **Progression, streaks & specialty unlocks** | S-M | Levels, case-count milestones, streaks — the gamification layer that makes it something students *want* to open daily, the same mechanic that makes language-learning and coding-practice apps sticky. |
| 21 | **Mentor matching** | M | Pair students/interns with attending doctors who can browse practice-session transcripts and leave feedback. Gives senior doctors a reason to engage too (teaching reputation — ties into Phase 4's social layer) and creates a real human relationship the app is the venue for, not just a solo AI drill. |
| 22 | **Institutional/cohort accounts** | L | Med schools and residency programs get an org account: a supervising faculty member sees their cohort's case-library progress and scoring in aggregate. This is also the first real **B2B monetization angle** — institutions paying for seats — see Phase 6. |
| 23 | **CME credit tracking** | M | Once Board of Doctors (Phase 4) and Practice Mode both exist, formal continuing-education hour tracking becomes possible — most licensed doctors need CME credits annually. If RxPulse can certify hours spent on structured case discussion/practice, that's a genuine reason for a *licensed* doctor to keep using the training side of the app, not just the clinical side. |

## Phase 4 — Community & knowledge sharing: social layer for doctors **NEW pillar**

| # | Feature | Effort | Why now |
|---|---|---|---|
| 24 | **AI-assisted case de-identification** | M | **Hard prerequisite, not optional**, before anything below ships. Before a case write-up can be posted publicly, run it through an AI redaction pass (strip name/DOB/location/any identifying detail) plus a doctor confirmation step before publish. This is a legal/ethical gate, not a nice-to-have, given the app already handles real clinical data. |
| 25 | **Board of Doctors** | L | Private, per-case, multi-doctor discussion thread — extends the existing `consultation_referrals`/`prescription_cosigns` architecture from "one referred doctor" to a full collaborative review for complex real cases. This stays private to the doctors on the case. |
| 26 | **Case-sharing feed** | L | The public/broadcast layer: once a case is de-identified (#24), a doctor can optionally share it — or a "lesson learned" write-up — to a feed others can browse, comment on, and learn from. Achievements (100 consultations, a tricky case solved, mentoring milestones) also post here, which is what makes it feel like a professional social feed rather than a forum. |
| 27 | **Follow / endorse / comment** | S-M | Standard social primitives, scoped to a verified-doctor-only network (ties into Phase 1's credential verification — this only works if you trust everyone posting is really a doctor). |
| 28 | **Curated teaching case library** | M | Once the feed exists, the best de-identified case write-ups (editorially or community-upvote curated) get pulled into a searchable library — feeds directly back into Phase 3's practice case library as real-world-sourced content over time, not just synthetic AI cases. |

## Phase 5 — Telemedicine & extended care (P1-P2)

| # | Feature | Effort | Why now |
|---|---|---|---|
| 29 | **Video/audio telemedicine** | XL | Still the single biggest feature for "go-to app" credibility — most patients expect to actually see a doctor. Warrants its own dedicated planning pass when you're ready. |
| 30 | **Vitals / health metrics tracking** | M | Patient-logged BP/glucose/weight with trend charts, most valuable for the chronic-disease patients who'll also use follow-up reminders (#14). |
| 31 | **Second-opinion marketplace** **NEW** | M | A patient (or their doctor) can request a paid second opinion from a specialist, reusing the referral rails + ratings (#15) to help pick who, and payments (Phase 6) to handle the transaction. Natural convergence point of three other items on this list. |

## Phase 6 — Payments & monetization model (P2)

The app currently has no revenue mechanism at all. This needs to be a deliberate multi-sided model, not just "add a Stripe button."

**Revenue streams:**
1. **Per-consultation fee** — patient pays for a consultation, platform takes a cut, doctor gets the rest (a marketplace split, not a simple checkout).
2. **Doctor subscription tiers** — free tier (current default AI model, basic features) vs paid tier (Deep Quest Mode, priority/deep-tier AI models, brand-picker priority lists beyond a free cap, Practice Mode analytics for their mentees, Board of Doctors posting).
3. **Institutional licensing** — med schools/residency programs pay per-seat for cohort accounts (Phase 3, #22) and CME certification (#23). Likely the most predictable, highest-value B2B revenue on this list.
4. **Second-opinion marketplace fees** (#31) — platform cut on specialist second-opinion transactions.
5. **Patient subscription** (optional, lower priority) — unlimited home-remedies chat, priority booking.

**Technical approach:**
- **Gateway**: Stripe Connect (or regional equivalent — the existing manufacturer/brand data already skews Indian, so Razorpay is worth evaluating as a primary or parallel gateway depending on the target launch market) for marketplace-style split payouts between platform and doctor.
- **Subscription billing** for doctor and institutional tiers (Stripe Billing or equivalent).
- **Payout/KYC onboarding** for doctors (Stripe Connect Express onboarding handles most of this out of the box).

| # | Feature | Effort |
|---|---|---|
| 32 | Per-consultation marketplace payments (Stripe Connect) | L |
| 33 | Doctor subscription tiers | M |
| 34 | Institutional/cohort billing | M |
| 35 | Clinic/organization multi-doctor accounts | XL |
| 36 | Pharmacy e-prescription fulfillment | L |

## Phase 7 — Reach (P2-P3)

| # | Feature | Effort |
|---|---|---|
| 37 | Multi-language support | XL |
| 38 | Mobile app / PWA + push notifications | L |
| 39 | Insurance claims integration | XL |

---

## Suggested execution order (flat)

1. AI urgency triage
2. Red-flag escalation UX
3. Notification system
4. Two-factor auth
5. Doctor credential verification
6. Audit log
7. Media/file attachments
8. Lab report AI interpretation
9. Deep Quest Mode
10. Episode-aware patient knowledge base
11. Direct doctor-patient messaging
12. Real scheduling/availability calendar
13. Deterministic drug interaction/allergy check
14. Follow-up/care-plan reminders
15. Doctor ratings & reviews
16. Doctor directory filters
17. Prescription templates
18. Simulated AI-patient case library
19. Diagnostic scoring & feedback engine
20. Progression/streaks/unlocks
21. Mentor matching
22. Institutional/cohort accounts
23. CME credit tracking
24. AI-assisted case de-identification
25. Board of Doctors
26. Case-sharing feed
27. Follow/endorse/comment
28. Curated teaching case library
29. Video/audio telemedicine
30. Vitals tracking
31. Second-opinion marketplace
32. Per-consultation marketplace payments
33. Doctor subscription tiers
34. Institutional/cohort billing
35. Clinic/organization accounts
36. Pharmacy integration
37. Multi-language support
38. Mobile app/PWA
39. Insurance integration

## One honest tension worth deciding explicitly

Items 1-17 (Phases 1-2) are the safe, compounding path — every one builds on existing architecture with no new infrastructure decisions. Items 18-28 (Phases 3-4, the intern/education + social pillars) are the **growth bet** you're describing: they're what could make RxPulse something people are emotionally attached to before they're even doctors, but they're also a genuinely large, mostly-new build (case library, scoring engine, gamification, feed, moderation, de-identification pipeline) that competes for the same engineering time as the safety/communication basics. My honest recommendation: land items 1-6 (Phase 1, it's small and safety-critical) first no matter what, then make a real choice — either keep working down the compounding list (7-17) before starting Phase 3/4, or pull Phase 3's education track forward right after Phase 1 if stickiness/growth is genuinely the more urgent problem than incremental clinical polish right now. Trying to do both halfway is the one path I'd actively avoid.
