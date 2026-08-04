"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Code2,
  Megaphone,
  BarChart3,
  Users,
  Landmark,
  Palette,
  Handshake,
  ClipboardList,
  MessageCircle,
  Boxes,
  Smile,
  Meh,
  Zap,
  ArrowRight,
  FileEdit,
  Library,
  Radio,
  Sparkles,
  Check,
} from "lucide-react";
import { Button, Card, Badge } from "@/components/ui";
import { PulseBar } from "@/components/PulseBar";
import { useStore } from "@/store/useStore";
import { cn } from "@/lib/utils";
import type { InterviewConfig, InterviewMode } from "@/types";

const DOMAINS: { label: string; icon: typeof Code2; desc: string }[] = [
  { label: "Software Engineering", icon: Code2, desc: "Coding, systems & technical depth" },
  { label: "Marketing", icon: Megaphone, desc: "Growth, brand & campaign thinking" },
  { label: "Data Science", icon: BarChart3, desc: "Statistics, ML & data storytelling" },
  { label: "HR", icon: Users, desc: "People, culture & talent scenarios" },
  { label: "Finance", icon: Landmark, desc: "Analysis, valuation & markets" },
  { label: "UI/UX", icon: Palette, desc: "Design thinking & product craft" },
  { label: "Sales", icon: Handshake, desc: "Pitching, negotiation & closing" },
  { label: "Product Management", icon: ClipboardList, desc: "Strategy, roadmaps & tradeoffs" },
];

const DIFFICULTIES: InterviewConfig["difficulty"][] = ["Easy", "Medium", "Hard"];

const TYPES: { label: InterviewConfig["type"]; icon: typeof Code2 }[] = [
  { label: "Technical", icon: Code2 },
  { label: "HR", icon: Users },
  { label: "Behavioral", icon: MessageCircle },
  { label: "System Design", icon: Boxes },
];

const LANGUAGES = ["English", "Hindi", "Spanish", "French"];

const PERSONALITIES: { label: InterviewConfig["personality"]; icon: typeof Smile; desc: string }[] = [
  { label: "Friendly", icon: Smile, desc: "Warm, encouraging tone" },
  { label: "Neutral", icon: Meh, desc: "Balanced, professional" },
  { label: "Strict", icon: Zap, desc: "Fast-paced, high pressure" },
];

const MODES: {
  value: InterviewMode;
  title: string;
  desc: string;
  icon: typeof FileEdit;
  badge?: string;
}[] = [
  {
    value: "own",
    title: "My Own Questions",
    desc: "Paste or upload the exact questions you want to practice.",
    icon: FileEdit,
  },
  {
    value: "bank",
    title: "System Generated Question Bank",
    desc: "A curated set of questions matched to your domain & difficulty.",
    icon: Library,
    badge: "Recommended",
  },
  {
    value: "adaptive",
    title: "Live Adaptive Interview",
    desc: "The AI adjusts follow-up questions in real time as you answer.",
    icon: Radio,
  },
];

function OptionPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full px-4 py-2 text-sm border transition-all duration-200",
        active
          ? "bg-[var(--violet)] text-white border-[var(--violet)]"
          : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--violet)]/50"
      )}
    >
      {children}
    </button>
  );
}

export default function InterviewSetupPage() {
  const router = useRouter();
  const config = useStore((s) => s.interviewConfig);
  const setConfig = useStore((s) => s.setInterviewConfig);
  const mode = useStore((s) => s.interviewMode);
  const setMode = useStore((s) => s.setInterviewMode);

  function handleContinue() {
    if (mode === "own") {
      router.push("/interview/questions");
    } else {
      router.push("/interview/study");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 md:px-8 py-12">
      <div className="mb-10">
        <PulseBar bars={7} seed={5} height={20} className="mb-5" />
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Set up your interview
        </h1>
        <p className="text-sm text-[var(--muted)] mt-2">
          Tune every dial — the AI interviewer adapts its questions and tone accordingly.
        </p>
      </div>

      <div className="flex flex-col gap-8">
        {/* Domain — premium cards */}
        <div>
          <p className="text-sm font-medium mb-4">Domain</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {DOMAINS.map((d, i) => {
              const active = config.domain === d.label;
              return (
                <motion.button
                  key={d.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.04 }}
                  whileHover={{ y: -3 }}
                  onClick={() => setConfig({ domain: d.label })}
                  className={cn(
                    "text-left rounded-2xl border p-4 transition-all duration-200",
                    active
                      ? "border-[var(--violet)] bg-[var(--violet)]/10 shadow-[0_0_30px_-10px_rgba(108,92,231,0.5)]"
                      : "border-[var(--line)] hover:border-[var(--violet)]/40 bg-[var(--surface)]/60"
                  )}
                >
                  <div className="flex items-center justify-between mb-3">
                    <d.icon size={18} className={active ? "text-[var(--violet-hi)]" : "text-[var(--muted)]"} />
                    {active && <Check size={14} className="text-[var(--violet-hi)]" />}
                  </div>
                  <p className="text-sm font-medium text-[var(--text)]">{d.label}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">{d.desc}</p>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Interview mode — premium cards */}
        <div>
          <p className="text-sm font-medium mb-4">Interview mode</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {MODES.map((m, i) => {
              const active = mode === m.value;
              return (
                <motion.button
                  key={m.value}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  whileHover={{ y: -3 }}
                  onClick={() => setMode(m.value)}
                  className={cn(
                    "relative text-left rounded-2xl border p-5 transition-all duration-200",
                    active
                      ? "border-[var(--cyan)] bg-[var(--cyan)]/10 shadow-[0_0_30px_-10px_rgba(34,211,238,0.45)]"
                      : "border-[var(--line)] hover:border-[var(--cyan)]/40 bg-[var(--surface)]/60"
                  )}
                >
                  {m.badge && (
                    <Badge tone="violet" className="absolute -top-2.5 right-4">
                      <Sparkles size={10} /> {m.badge}
                    </Badge>
                  )}
                  <m.icon size={20} className={active ? "text-cyan-300" : "text-[var(--muted)]"} />
                  <p className="text-sm font-semibold text-[var(--text)] mt-3">{m.title}</p>
                  <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">{m.desc}</p>
                </motion.button>
              );
            })}
          </div>
        </div>

        <Card>
          <p className="text-sm font-medium mb-4">Difficulty</p>
          <div className="grid grid-cols-3 gap-3">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                onClick={() => setConfig({ difficulty: d })}
                className={cn(
                  "rounded-xl border py-3 text-sm font-medium transition-all",
                  config.difficulty === d
                    ? "border-[var(--violet)] bg-[var(--violet)]/10 text-[var(--text)]"
                    : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--violet)]/40"
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <p className="text-sm font-medium mb-4">Interview type</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {TYPES.map((t) => (
              <button
                key={t.label}
                onClick={() => setConfig({ type: t.label })}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border py-4 text-xs font-medium transition-all",
                  config.type === t.label
                    ? "border-[var(--violet)] bg-[var(--violet)]/10 text-[var(--text)]"
                    : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--violet)]/40"
                )}
              >
                <t.icon size={18} />
                {t.label}
              </button>
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Card>
            <p className="text-sm font-medium mb-4">Language</p>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <OptionPill key={l} active={config.language === l} onClick={() => setConfig({ language: l })}>
                  {l}
                </OptionPill>
              ))}
            </div>
          </Card>

          <Card>
            <p className="text-sm font-medium mb-4">Interviewer personality</p>
            <div className="flex flex-col gap-2">
              {PERSONALITIES.map((p) => (
                <button
                  key={p.label}
                  onClick={() => setConfig({ personality: p.label })}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all",
                    config.personality === p.label
                      ? "border-[var(--violet)] bg-[var(--violet)]/10"
                      : "border-[var(--line)] hover:border-[var(--violet)]/40"
                  )}
                >
                  <p.icon size={16} className="text-[var(--violet)] shrink-0" />
                  <span>
                    <span className="text-sm text-[var(--text)] block">{p.label}</span>
                    <span className="text-xs text-[var(--muted)]">{p.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-10 flex justify-end"
      >
        <Button size="lg" magnetic onClick={handleContinue}>
          {mode === "own" ? "Add my questions" : "Continue to study screen"} <ArrowRight size={16} />
        </Button>
      </motion.div>
    </div>
  );
}
