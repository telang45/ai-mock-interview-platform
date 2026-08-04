"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  Mic,
  Gauge,
  Sparkles,
  ArrowRight,
  PlayCircle,
  ScanFace,
  MessageSquareText,
  BarChart3,
} from "lucide-react";
import { Button, Card, Badge } from "@/components/ui";
import { PulseBar } from "@/components/PulseBar";

const FEATURES = [
  {
    icon: ScanFace,
    title: "Facial confidence tracking",
    desc: "Computer vision reads micro-expressions and posture to score how confident you appear, frame by frame.",
  },
  {
    icon: Eye,
    title: "Eye contact analysis",
    desc: "Know exactly when you looked away — and how often top candidates hold the camera's gaze.",
  },
  {
    icon: Mic,
    title: "Speech pace & fillers",
    desc: "Catches 'um', 'like', and rushed pacing in real time, so you can course-correct mid-answer.",
  },
  {
    icon: BarChart3,
    title: "Session-over-session reports",
    desc: "Radar charts, trend lines, and filler-word breakdowns after every mock interview.",
  },
];

const STEPS = [
  {
    title: "Set the scene",
    desc: "Pick a domain, difficulty, interview type, and even your interviewer's personality.",
  },
  {
    title: "Interview live",
    desc: "Answer on camera while the AI interviewer asks questions and quietly scores your delivery.",
  },
  {
    title: "Get coached",
    desc: "Walk away with a full report — technical depth, communication, confidence, body language.",
  },
];

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 30 });

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = heroRef.current?.getBoundingClientRect();
    if (!r) return;
    setSpot({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
  }

  return (
    <div>
      {/* HERO */}
      <section
        ref={heroRef}
        onMouseMove={onMove}
        className="relative overflow-hidden bg-grid border-b border-[var(--line)]"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-[background] duration-300"
          style={{
            background: `radial-gradient(600px circle at ${spot.x}% ${spot.y}%, rgba(108,92,231,0.16), transparent 60%)`,
          }}
        />
        <div className="mx-auto max-w-7xl px-6 md:px-8 pt-20 pb-24 md:pt-28 md:pb-32 relative">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge tone="violet" className="mb-6">
              <Sparkles size={12} /> AI Mock Interview Coach
            </Badge>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05 }}
            className="font-display text-[13vw] leading-[0.95] sm:text-6xl md:text-7xl font-semibold tracking-tight max-w-4xl"
          >
            Rehearse the interview,
            <br />
            not just the <span className="text-gradient">answers.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mt-6 max-w-xl text-base md:text-lg text-[var(--muted)]"
          >
            Prepr.ai watches your face, listens to your voice, and coaches your
            delivery in real time — so the first time you&apos;re truly confident
            isn&apos;t in front of the hiring manager.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Link href="/interview/setup">
              <Button size="lg" magnetic>
                Start Interview <ArrowRight size={16} />
              </Button>
            </Link>
            <Button variant="outline" size="lg" magnetic>
              <PlayCircle size={18} /> Watch demo
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="mt-16 flex items-center gap-4"
          >
            <PulseBar bars={40} seed={11} height={54} className="max-w-xl" />
          </motion.div>
        </div>
      </section>

      {/* DEMO VIDEO */}
      <section className="mx-auto max-w-7xl px-6 md:px-8 py-20">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
          <Card className="p-2 md:p-3" glow>
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[var(--surface-2)] flex items-center justify-center">
              <div className="absolute inset-0 bg-grid opacity-40" />
              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.96 }}
                className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--violet)] text-white shadow-[0_0_60px_-10px_rgba(108,92,231,0.8)]"
                aria-label="Play demo video"
              >
                <PlayCircle size={34} />
              </motion.button>
              <span className="absolute bottom-5 left-5 text-xs text-[var(--muted)] font-mono-data">
                00:47 — &ldquo;Live confidence &amp; eye-contact overlay&rdquo;
              </span>
            </div>
          </Card>
        </motion.div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-6 md:px-8 py-10 md:py-20">
        <div className="max-w-xl mb-14">
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight">
            Everything a career coach would notice — automated.
          </h2>
          <p className="mt-4 text-[var(--muted)]">
            Four signals candidates almost never get honest feedback on.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
            >
              <Card className="h-full" glow>
                <f.icon size={22} className="text-[var(--cyan)] mb-4" />
                <h3 className="font-display font-semibold text-[var(--text)] mb-2">
                  {f.title}
                </h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  {f.desc}
                </p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-t border-[var(--line)] bg-[var(--surface)]/40">
        <div className="mx-auto max-w-7xl px-6 md:px-8 py-20">
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight mb-14">
            How it works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-6 left-[16.5%] right-[16.5%] h-px bg-[var(--line)]" />
            {STEPS.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="relative"
              >
                <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--violet)]/40 bg-[var(--ink)] font-mono-data text-sm text-[var(--violet)] mb-5">
                  0{i + 1}
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">
                  {s.title}
                </h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed max-w-xs">
                  {s.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 md:px-8 py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <MessageSquareText size={28} className="mx-auto mb-6 text-[var(--violet)]" />
          <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight max-w-2xl mx-auto">
            Your next interview deserves a dry run.
          </h2>
          <div className="mt-8 flex justify-center">
            <Link href="/interview/setup">
              <Button size="lg" magnetic>
                <Gauge size={16} /> Start your first interview
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-[var(--line)] py-10">
        <div className="mx-auto max-w-7xl px-6 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--muted)]">
          <span>© {new Date().getFullYear()} Prepr.ai — practice makes present.</span>
          <div className="flex items-center gap-2">
            <PulseBar bars={8} seed={2} height={16} live={false} />
          </div>
        </div>
      </footer>
    </div>
  );
}
