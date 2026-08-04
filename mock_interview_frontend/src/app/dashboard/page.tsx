"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlayCircle,
  FileText,
  LineChart as LineChartIcon,
  Settings,
  Flame,
  ArrowUpRight,
  Upload,
  History,
  Crown,
  Filter,
  CalendarRange,
  MessageSquareWarning,
  Gauge,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, Badge, ProgressRing, Skeleton, Button } from "@/components/ui";
import { PulseBar } from "@/components/PulseBar";
import { ErrorState } from "@/components/StateViews";
import { fetchDashboardSummary } from "@/services/dashboard";
import type { DashboardSummary } from "@/types";

const DOMAIN_FILTERS = ["All", "Software Engineering", "Data Science", "Product Management", "HR"];

const PAST_INTERVIEWS = [
  { role: "Frontend Engineer", company: "Vertex Labs", score: 88, date: "Jul 26" },
  { role: "Full-Stack Developer", company: "Northwind", score: 74, date: "Jul 22" },
  { role: "React Developer", company: "Orbit Studio", score: 81, date: "Jul 17" },
];

const ACTION_CARDS = [
  {
    href: "/interview/setup",
    icon: PlayCircle,
    title: "Start New Interview",
    desc: "Configure domain & difficulty",
    tone: "violet" as const,
  },
  {
    href: "/dashboard",
    icon: FileText,
    title: "Resume Analysis",
    desc: "Get ATS & content feedback",
    tone: "cyan" as const,
  },
  {
    href: "/progress",
    icon: LineChartIcon,
    title: "Progress",
    desc: "Track trends over time",
    tone: "success" as const,
  },
  {
    href: "/dashboard",
    icon: Settings,
    title: "Settings",
    desc: "Language, camera, notifications",
    tone: "neutral" as const,
  },
];

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [domain, setDomain] = useState("All");
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d">("7d");
  const [showFilters, setShowFilters] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardSummary({ domain });
      setSummary(data);
    } catch {
      setError("Couldn't load your dashboard data. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
// eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount pattern
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain, dateRange]);

  return (
    <div className="mx-auto max-w-7xl px-6 md:px-8 py-10">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">
            Welcome back, Devang
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            You&apos;re on a 6-day practice streak. Keep it going.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-amber-300 text-sm">
            <Flame size={16} /> 6-day streak
          </div>
          <Link
            href="/interview/history"
            className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm text-[var(--text)] hover:border-[var(--violet)]/60 transition-colors"
          >
            <History size={16} /> Interview History
          </Link>
          <Link href="/interview/setup">
            <Button size="md">
              <PlayCircle size={16} /> Start New Interview
            </Button>
          </Link>
          <span
            title="Premium plans coming soon — frontend teaser only"
            className="flex items-center gap-2 rounded-full border border-[var(--violet)]/40 bg-gradient-to-r from-[var(--violet)]/15 to-[var(--cyan)]/15 px-4 py-2 text-sm text-[var(--text)] cursor-default"
          >
            <Crown size={14} className="text-amber-300" /> Premium
          </span>
        </div>
      </div>

      {/* filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="flex items-center gap-2 text-xs text-[var(--muted)] hover:text-[var(--text)] transition-colors"
        >
          <Filter size={13} /> Filters
        </button>
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full flex flex-wrap items-center gap-4 rounded-xl border border-[var(--line)] bg-[var(--surface)]/60 p-4"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-[var(--muted)]">Domain</span>
                {DOMAIN_FILTERS.map((d) => (
                  <button
                    key={d}
                    onClick={() => setDomain(d)}
                    className={`rounded-full px-3 py-1.5 text-xs border transition-colors ${
                      domain === d
                        ? "bg-[var(--violet)] text-white border-[var(--violet)]"
                        : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <CalendarRange size={13} className="text-[var(--muted)]" />
                {(["7d", "30d", "90d"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setDateRange(r)}
                    className={`rounded-full px-3 py-1.5 text-xs border transition-colors ${
                      dateRange === r
                        ? "bg-[var(--cyan)]/20 text-cyan-300 border-[var(--cyan)]/40"
                        : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    Last {r}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {error && <ErrorState message={error} onRetry={load} className="mb-6" />}

      {/* top stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-1 flex items-center gap-6" glow>
          {loading ? (
            <Skeleton className="h-[120px] w-[120px] rounded-full" />
          ) : (
            <ProgressRing value={summary?.overallScore ?? 82} sub="/ 100" />
          )}
          <div>
            <p className="text-xs text-[var(--muted)] mb-1">Overall score</p>
            <p className="font-display text-lg font-semibold">Strong performer</p>
            <p className="text-xs text-emerald-400 flex items-center gap-1 mt-1">
              <ArrowUpRight size={12} /> +6 pts this week
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2" glow>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-[var(--text)]">Confidence trend</p>
            <Badge tone="violet">Last 7 sessions</Badge>
          </div>
          {loading ? (
            <Skeleton className="h-[140px] w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={summary?.confidenceTrend ?? []} margin={{ left: -20 }}>
                <defs>
                  <linearGradient id="conf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--violet)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--violet)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  dataKey="session"
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="confidence"
                  stroke="var(--violet)"
                  strokeWidth={2}
                  fill="url(#conf)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* filler words + pace charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-[var(--text)] flex items-center gap-2">
              <MessageSquareWarning size={14} className="text-amber-300" /> Filler words
            </p>
            <Badge tone="warning">Trending down</Badge>
          </div>
          {loading ? (
            <Skeleton className="h-[120px] w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={summary?.fillerWordsTrend ?? []} margin={{ left: -20 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="session" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 10, fontSize: 12 }}
                />
                <Bar dataKey="fillers" fill="var(--amber)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-[var(--text)] flex items-center gap-2">
              <Gauge size={14} className="text-cyan-300" /> Pace (WPM)
            </p>
            <Badge tone="cyan">Ideal: 120–150</Badge>
          </div>
          {loading ? (
            <Skeleton className="h-[120px] w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={summary?.paceTrend ?? []} margin={{ left: -20 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="session" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 10, fontSize: 12 }}
                />
                <Line type="monotone" dataKey="wpm" stroke="var(--cyan)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* action cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {ACTION_CARDS.map((c, i) => (
          <motion.div
            key={c.title}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
          >
            <Link href={c.href}>
              <Card glow className="h-full cursor-pointer">
                <div className="flex items-center justify-between mb-6">
                  <c.icon size={20} className="text-[var(--violet)]" />
                  <ArrowUpRight
                    size={14}
                    className="text-[var(--muted)] group-hover:text-[var(--text)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                  />
                </div>
                <p className="font-display font-semibold text-[var(--text)]">{c.title}</p>
                <p className="text-xs text-[var(--muted)] mt-1">{c.desc}</p>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* previous interviews */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <p className="font-display font-semibold">Previous interviews</p>
            <Link href="/interview/history" className="text-xs text-[var(--violet)] hover:underline">
              View all
            </Link>
          </div>
          <div className="flex flex-col divide-y divide-[var(--line)]">
            {(loading ? Array.from({ length: 3 }) : PAST_INTERVIEWS).map((it, i) =>
              loading || !it ? (
                <div key={i} className="py-4 flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-2.5 w-1/4" />
                  </div>
                </div>
              ) : (
                <div key={i} className="py-4 flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-[var(--surface-2)] flex items-center justify-center font-mono-data text-xs text-[var(--violet)] shrink-0">
                    {(it as (typeof PAST_INTERVIEWS)[number]).score}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text)] truncate">
                      {(it as (typeof PAST_INTERVIEWS)[number]).role}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {(it as (typeof PAST_INTERVIEWS)[number]).company} ·{" "}
                      {(it as (typeof PAST_INTERVIEWS)[number]).date}
                    </p>
                  </div>
                  <Link
                    href="/interview/report"
                    className="text-xs text-[var(--muted)] hover:text-[var(--violet)] shrink-0"
                  >
                    View report
                  </Link>
                </div>
              )
            )}
          </div>
        </Card>

        {/* resume + recommended */}
        <div className="flex flex-col gap-6">
          <Card>
            <p className="font-display font-semibold mb-4">Resume</p>
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--line)] p-4">
              <Upload size={18} className="text-[var(--muted)]" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[var(--text)] truncate">Devang_Resume_v3.pdf</p>
                <p className="text-xs text-[var(--muted)]">Uploaded Jul 21 · ATS score 79</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" className="w-full mt-4">
              Replace file
            </Button>
          </Card>

          <Card>
            <p className="font-display font-semibold mb-4">Recommended practice</p>
            <div className="flex flex-col gap-3">
              {[
                { label: "System Design basics", tag: "Hard" },
                { label: "Behavioral: leadership", tag: "Medium" },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex items-center justify-between rounded-xl bg-[var(--surface-2)] px-4 py-3"
                >
                  <span className="text-sm text-[var(--text)]">{r.label}</span>
                  <Badge tone="warning">{r.tag}</Badge>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <PulseBar bars={16} seed={13} height={24} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
