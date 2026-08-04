"use client";

import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Flame, Gauge, Timer, Hash, TrendingUp } from "lucide-react";
import { Card, Badge } from "@/components/ui";
import { MOCK_HISTORY } from "@/lib/utils";

const STATS = [
  { icon: Gauge, label: "Avg. confidence", value: "76%", trend: "+8% vs last week" },
  { icon: Timer, label: "Avg. speaking pace", value: "132 wpm", trend: "Near ideal range" },
  { icon: Hash, label: "Sessions completed", value: "24", trend: "6 this week" },
  { icon: Flame, label: "Current streak", value: "6 days", trend: "Best: 11 days" },
];

const SESSIONS = [
  { role: "Frontend Engineer", domain: "Technical", score: 88, date: "Jul 26" },
  { role: "Full-Stack Developer", domain: "System Design", score: 74, date: "Jul 22" },
  { role: "React Developer", domain: "Behavioral", score: 81, date: "Jul 17" },
  { role: "Product Engineer", domain: "HR", score: 69, date: "Jul 12" },
  { role: "Frontend Engineer", domain: "Technical", score: 63, date: "Jul 06" },
];

export default function ProgressPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 md:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">
          Your progress
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Every rep compounds. Here&apos;s the trend line to prove it.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {STATS.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Card glow>
              <s.icon size={18} className="text-[var(--violet)] mb-4" />
              <p className="font-display text-2xl font-semibold">{s.value}</p>
              <p className="text-xs text-[var(--muted)] mt-1">{s.label}</p>
              <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-2">
                <TrendingUp size={11} /> {s.trend}
              </p>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="mb-8">
        <p className="text-sm font-medium mb-4">Confidence vs. pace over time</p>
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
            <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted)" }} />
            <Line type="monotone" dataKey="confidence" name="Confidence" stroke="var(--violet)" strokeWidth={2.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="pace" name="Pace" stroke="var(--cyan)" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <p className="text-sm font-medium mb-4">Interview history</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--muted)] border-b border-[var(--line)]">
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Focus</th>
                <th className="pb-3 font-medium">Score</th>
                <th className="pb-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {SESSIONS.map((s) => (
                <tr key={s.role + s.date} className="text-[var(--text)]">
                  <td className="py-3">{s.role}</td>
                  <td className="py-3 text-[var(--muted)]">{s.domain}</td>
                  <td className="py-3">
                    <Badge tone={s.score >= 80 ? "success" : s.score >= 65 ? "cyan" : "warning"}>
                      {s.score}
                    </Badge>
                  </td>
                  <td className="py-3 text-[var(--muted)]">{s.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
