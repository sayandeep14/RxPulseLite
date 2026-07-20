"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { PulseLogo } from "@/components/PulseLogo";
import { CustomCursor } from "@/components/landing/CustomCursor";
import { Magnetic } from "@/components/landing/Magnetic";
import { buttonClasses } from "@/lib/ui";

const PulseScene = dynamic(() => import("@/components/three/PulseScene"), {
  ssr: false,
  loading: () => null,
});

const EASE = [0.22, 1, 0.36, 1] as const;

const heroContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
};
const heroItem = {
  hidden: { opacity: 0, y: 28, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
};

const features = [
  {
    title: "AI-guided intake",
    body: "The assistant asks focused, one-at-a-time follow-up questions until it's genuinely confident — just like a thorough colleague.",
    icon: "🩺",
  },
  {
    title: "Suggested, never imposed",
    body: "Diagnosis, tests and medicines come as editable suggestions. You review, adjust, and stay fully in control.",
    icon: "✍️",
  },
  {
    title: "E-signed prescriptions",
    body: "Nothing is finalized until you confirm with your PIN. Every prescription is doctor-verified and printable.",
    icon: "✅",
  },
  {
    title: "History that travels",
    body: "Past visits and prescriptions inform every new consultation, so the AI reasons with the full picture.",
    icon: "📈",
  },
];

export function LandingPage() {
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 600], [0, -120]);
  const heroOpacity = useTransform(scrollY, [0, 420], [1, 0]);

  return (
    <div className="relative min-h-screen bg-[#04141b] text-white overflow-x-hidden">
      <CustomCursor />

      {/* 3D background */}
      <div className="fixed inset-0 z-0">
        <PulseScene variant="hero" />
      </div>
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-transparent via-[#04141b]/30 to-[#04141b] pointer-events-none" />

      {/* ambient glows */}
      <div className="aurora-glow top-[-10%] left-[-5%] w-[45vw] h-[45vw] bg-teal-500/20 z-0" />
      <div
        className="aurora-glow bottom-[10%] right-[-8%] w-[40vw] h-[40vw] bg-cyan-500/15 z-0"
        style={{ animationDelay: "2.5s" }}
      />

      {/* Nav */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5"
      >
        <PulseLogo light />
        <Magnetic>
          <Link href="/login" className={buttonClasses({ variant: "glow", size: "sm" })}>
            Enter app
          </Link>
        </Magnetic>
      </motion.header>

      {/* Hero */}
      <motion.section
        style={{ y: heroY, opacity: heroOpacity }}
        className="relative z-10 flex flex-col items-center text-center px-6 pt-20 pb-28 sm:pt-28"
      >
        {/* readability scrim sits behind the copy, blurs the animation underneath */}
        <div className="text-scrim" aria-hidden />

        <motion.div
          variants={heroContainer}
          initial="hidden"
          animate="show"
          className="relative flex flex-col items-center"
        >
          <motion.span
            variants={heroItem}
            className="text-xs uppercase tracking-[0.2em] text-teal-300/90 border border-teal-400/25 rounded-full px-4 py-1.5 bg-teal-400/10 backdrop-blur-sm"
          >
            An AI copilot for clinicians
          </motion.span>

          <motion.h1
            variants={heroItem}
            className="mt-6 text-4xl sm:text-6xl font-semibold tracking-tight max-w-3xl leading-[1.1] [text-shadow:0_2px_30px_rgba(4,20,27,0.8)]"
          >
            The pulse of better
            <br />
            <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
              clinical decisions
            </span>
          </motion.h1>

          <motion.p
            variants={heroItem}
            className="mt-6 text-base sm:text-lg text-slate-200/90 max-w-xl leading-relaxed [text-shadow:0_1px_20px_rgba(4,20,27,0.9)]"
          >
            RxPulse takes the history, reasons through the differential, and drafts the prescription —
            then hands it to you to review and e-sign. Faster consultations, your judgment intact.
          </motion.p>

          <motion.div variants={heroItem} className="mt-10 flex flex-col sm:flex-row items-center gap-3">
            <Magnetic>
              <Link href="/login" className={buttonClasses({ variant: "glow", size: "lg" })}>
                Get started →
              </Link>
            </Magnetic>
            <Magnetic strength={0.25}>
              <a
                href="#how"
                className={buttonClasses({
                  variant: "secondary",
                  size: "lg",
                  className: "!border-white/25 !text-white hover:!bg-white/10 backdrop-blur-sm",
                })}
              >
                See how it works
              </a>
            </Magnetic>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0.4] }}
          transition={{ delay: 1.2, duration: 2.4, repeat: Infinity, repeatDelay: 0.4 }}
          className="mt-16 text-xs text-slate-400 flex flex-col items-center gap-1"
        >
          <span>scroll to explore</span>
          <span className="text-base">↓</span>
        </motion.div>
      </motion.section>

      {/* Feature grid */}
      <section id="how" className="relative z-10 px-6 sm:px-10 py-24 max-w-5xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: EASE }}
          className="text-2xl sm:text-3xl font-semibold text-center"
        >
          Built around how doctors actually think
        </motion.h2>

        <div className="mt-14 grid sm:grid-cols-2 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              data-cursor-hover
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: i * 0.09, ease: EASE }}
              whileHover={{ y: -6 }}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
              }}
              className="group relative rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-6 overflow-hidden transition-colors hover:border-teal-400/40"
            >
              {/* cursor-tracked hover glow */}
              <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[radial-gradient(360px_circle_at_var(--mx,50%)_var(--my,0%),rgba(45,212,191,0.16),transparent_60%)]" />
              <div className="relative">
                <div className="text-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                  {f.icon}
                </div>
                <h3 className="mt-3 text-lg font-medium">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-300/80 leading-relaxed">{f.body}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Dual mode teaser */}
      <section className="relative z-10 px-6 sm:px-10 py-20 max-w-5xl mx-auto">
        <div className="grid sm:grid-cols-2 gap-5">
          <motion.div
            data-cursor-hover
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, ease: EASE }}
            whileHover={{ y: -4 }}
            className="rounded-2xl border border-teal-400/30 bg-gradient-to-br from-teal-500/15 to-transparent p-8 transition-shadow hover:shadow-[0_20px_60px_-20px_rgba(20,184,166,0.5)]"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">For doctors · live</span>
            <h3 className="mt-3 text-xl font-semibold">Your clinical copilot</h3>
            <p className="mt-2 text-sm text-slate-300/80 leading-relaxed">
              Run AI-assisted consultations, review suggestions, and generate e-signed prescriptions today.
            </p>
            <Magnetic>
              <Link href="/login" className={buttonClasses({ variant: "glow", size: "md", className: "mt-6" })}>
                Enter doctor app →
              </Link>
            </Magnetic>
          </motion.div>

          <motion.div
            data-cursor-hover
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, ease: EASE }}
            whileHover={{ y: -4 }}
            className="rounded-2xl border border-white/10 bg-white/5 p-8 transition-colors hover:border-white/20"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              For patients · coming soon
            </span>
            <h3 className="mt-3 text-xl font-semibold text-slate-200">Care in your pocket</h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Basic health queries, home-remedy guidance, and appointment booking — a patient mode is on the way.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm text-slate-500">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" /> In development
            </span>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-6 sm:px-10 py-12 border-t border-white/10 text-center">
        <div className="flex justify-center">
          <PulseLogo light />
        </div>
        <p className="mt-3 text-xs text-slate-500 max-w-md mx-auto">
          RxPulse is a decision-support tool for licensed clinicians. It does not diagnose or prescribe
          on its own — every suggestion must be reviewed and e-signed by a doctor.
        </p>
      </footer>
    </div>
  );
}
