import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { History, PlayCircle, Sparkles, GitCompare } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getDashboard, getUserId, type DashboardData } from "@/lib/api";

export const Route = createFileRoute("/dashboard")(  {
  head: () => ({
    meta: [
      { title: "Dashboard — InterviewLens" },
      { name: "description", content: "Track confidence, filler words and speaking pace across your mock interview sessions." },
      { property: "og:title", content: "Dashboard — InterviewLens" },
      { property: "og:description", content: "Your interview performance trends at a glance." },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getUserId()) {
      navigate({ to: "/" });
      return;
    }
    getDashboard()
      .then(setData)
      .catch(() => setData({ confidence_trend: [], filler_trend: [], pace_trend: [] }))
      .finally(() => setLoading(false));
  }, [navigate]);

  const confidence = (data?.confidence_trend ?? []).map((d, i) => ({
    name: `S${i + 1}`,
    value: Math.round((d.avg_confidence ?? 0) > 1 ? (d.avg_confidence ?? 0) : (d.avg_confidence ?? 0) * 100),
    date: d.date,
  }));
  const fillers = (data?.filler_trend ?? []).map((d, i) => ({
    name: `S${i + 1}`,
    value: d.total_fillers ?? 0,
    date: d.date,
  }));
  const pace = (data?.pace_trend ?? []).map((d, i) => ({
    name: `S${i + 1}`,
    value: d.avg_pace ?? 0,
    date: d.date,
  }));

  const latest = confidence.at(-1)?.value ?? 0;

  if (loading) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">Loading dashboard…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Your progress</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {confidence.length
              ? `${confidence.length} completed session(s). Latest confidence: ${latest}%.`
              : "Complete your first interview to populate these charts."}
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-primary-soft px-3 py-1.5 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" /> Unlock Pro Model — Coming Soon
        </span>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <ActionCard to="/setup" icon={<PlayCircle className="size-5" />} title="Start New Interview" subtitle="Pick a domain and mode" primary />
        <ActionCard to="/history" icon={<History className="size-5" />} title="Interview History" subtitle="Review past answers" />
        <ActionCard to="/compare" icon={<GitCompare className="size-5" />} title="Compare Sessions" subtitle="See what improved" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <ChartCard title="Confidence trend" subtitle="Average confidence score per session (%)">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={confidence}>
              <defs>
                <linearGradient id="conf" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip />
              <Area type="monotone" dataKey="value" stroke="var(--color-chart-1)" fill="url(#conf)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Filler words" subtitle="Total filler words per session">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={fillers}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip />
              <Bar dataKey="value" fill="var(--color-chart-3)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Speaking pace" subtitle="Average words per minute" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={pace}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="var(--color-chart-2)" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </AppShell>
  );
}

function ActionCard({
  to,
  icon,
  title,
  subtitle,
  primary,
}: {
  to: "/setup" | "/history" | "/compare";
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  primary?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`card-soft flex items-center gap-3 p-5 transition-transform hover:-translate-y-0.5 ${
        primary ? "bg-primary text-primary-foreground" : ""
      }`}
    >
      <span
        className={`flex size-10 items-center justify-center rounded-lg ${
          primary ? "bg-primary-foreground/15" : "bg-primary-soft text-primary"
        }`}
      >
        {icon}
      </span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className={`block text-xs ${primary ? "text-primary-foreground/75" : "text-muted-foreground"}`}>
          {subtitle}
        </span>
      </span>
    </Link>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card-soft p-5 ${className}`}>
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <p className="mb-4 text-xs text-muted-foreground">{subtitle}</p>
      {children}
    </section>
  );
}
