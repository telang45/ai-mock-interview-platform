"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import {
  Trophy,
  Cpu,
  MessageCircle,
  Gauge,
  PersonStanding,
  Download,
  RotateCcw,
  Smile,
  Meh,
  Frown,
} from "lucide-react";
import { Card, ProgressRing, Button, Badge } from "@/components/ui";
import { MOCK_RADAR, MOCK_HISTORY, MOCK_FILLERS } from "@/lib/utils";

const SCORE_CARDS = [
  { label: "Overall Score", value: 82, icon: Trophy, color: "var(--violet)" },
  { label: "Technical", value: 78, icon: Cpu, color: "var(--cyan)" },
  { label: "Communication", value: 85, icon: MessageCircle, color: "var(--amber)" },
  { label: "Confidence", value: 88, icon: Gauge, color: "var(--violet)" },
  { label: "Body Language", value: 74, icon: PersonStanding, color: "var(--cyan)" },
];

const EXPRESSION_TIMELINE = [
  { t: "0:00", mood: "neutral" },
  { t: "0:45", mood: "confident" },
  { t: "1:30", mood: "confident" },
  { t: "2:10", mood: "nervous" },
  { t: "2:50", mood: "confident" },
  { t: "3:40", mood: "neutral" },
];

const moodIcon = { confident: Smile, neutral: Meh, nervous: Frown } as const;
const moodColor = {
  confident: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
  neutral: "text-[var(--muted)] border-[var(--line)] bg-white/5",
  nervous: "text-amber-400 border-amber-400/30 bg-amber-400/10",
} as const;

export default function InterviewReportPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 md:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <Badge tone="violet" className="mb-3">
            Frontend Engineering · Technical
          </Badge>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">
            Interview report
          </h1>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="sm">
            <Download size={14} /> Export PDF
          </Button>
          <Link href="/interview/setup">
            <Button size="sm">
              <RotateCcw size={14} /> Retake
            </Button>
          </Link>
        </div>
      </div>

      {/* score cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {SCORE_CARDS.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
          >
            <Card className="flex flex-col items-center text-center !p-5" glow>
              <c.icon size={16} className="text-[var(--muted)] mb-3" />
              <ProgressRing value={c.value} size={84} stroke={7} color={c.color} />
              <p className="text-xs text-[var(--muted)] mt-3">{c.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* radar */}
        <Card>
          <p className="text-sm font-medium mb-4">Skill breakdown</p>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={MOCK_RADAR}>
              <PolarGrid stroke="var(--line)" />
              <PolarAngleAxis dataKey="skill" tick={{ fill: "var(--muted)", fontSize: 11 }} />
              <Radar
                dataKey="value"
                stroke="var(--violet)"
                fill="var(--violet)"
                fillOpacity={0.35}
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </Card>

        {/* line - confidence over time */}
        <Card>
          <p className="text-sm font-medium mb-4">Confidence over sessions</p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={MOCK_HISTORY} margin={{ left: -20 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="session" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  fontSize: 12,
                }}
              />
              <Line type="monotone" dataKey="confidence" stroke="var(--violet)" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* bar - filler words */}
        <Card>
          <p className="text-sm font-medium mb-4">Filler word frequency</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={MOCK_FILLERS} margin={{ left: -20 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="word" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" fill="var(--cyan)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* expression timeline */}
        <Card>
          <p className="text-sm font-medium mb-6">Expression timeline</p>
          <div className="relative flex justify-between items-start px-2">
            <div className="absolute top-4 left-2 right-2 h-px bg-[var(--line)]" />
            {EXPRESSION_TIMELINE.map((e, i) => {
              const Icon = moodIcon[e.mood as keyof typeof moodIcon];
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="relative z-10 flex flex-col items-center gap-2"
                >
                  <div
                    className={`h-8 w-8 rounded-full border flex items-center justify-center ${
                      moodColor[e.mood as keyof typeof moodColor]
                    }`}
                  >
                    <Icon size={14} />
                  </div>
                  <span className="text-[10px] font-mono-data text-[var(--muted)]">{e.t}</span>
                </motion.div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
