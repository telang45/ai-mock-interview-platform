"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Legend,
} from "recharts";
import { ArrowLeft, Sparkles, TrendingUp } from "lucide-react";
import { Card, Badge, Skeleton } from "@/components/ui";
import { ErrorState } from "@/components/StateViews";
import { compareSessions } from "@/services/history";
import type { InterviewSession } from "@/types";

function ComparisonView() {
  const params = useSearchParams();
  const idA = params.get("a");
  const idB = params.get("b");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [a, setA] = useState<InterviewSession | null>(null);
  const [b, setB] = useState<InterviewSession | null>(null);

  async function load() {
    if (!idA || !idB) {
      setError("Select two sessions from your history to compare.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await compareSessions(idA, idB);
      setA(result.a);
      setB(result.b);
    } catch {
      setError("Couldn't load the comparison. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
// eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount pattern
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idA, idB]);

  const radarData =
    a && b
      ? [
          { metric: "Confidence", A: a.confidence, B: b.confidence },
          { metric: "Score", A: a.score, B: b.score },
          { metric: "Pace fit", A: 100 - Math.abs(135 - a.paceWpm), B: 100 - Math.abs(135 - b.paceWpm) },
          { metric: "Filler control", A: 100 - a.fillerWords * 5, B: 100 - b.fillerWords * 5 },
        ]
      : [];

  return (
    <div className="mx-auto max-w-5xl px-6 md:px-8 py-10">
      <Link href="/interview/history" className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--text)] mb-6">
        <ArrowLeft size={13} /> Back to history
      </Link>
      <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight mb-2">
        Session comparison
      </h1>
      <p className="text-sm text-[var(--muted)] mb-8">See how your delivery changed between two sessions.</p>

      {error && <ErrorState message={error} onRetry={load} className="mb-6" />}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : a && b ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {[a, b].map((s, i) => (
              <Card key={s.id} glow>
                <Badge tone={i === 0 ? "violet" : "cyan"} className="mb-3">
                  {i === 0 ? "Session A" : "Session B"}
                </Badge>
                <p className="font-display font-semibold">{s.role}</p>
                <p className="text-xs text-[var(--muted)] mb-4">{s.domain} · {s.type} · {s.date}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="neutral">Score {s.score}</Badge>
                  <Badge tone="neutral">Confidence {s.confidence}%</Badge>
                  <Badge tone="neutral">{s.fillerWords} fillers</Badge>
                  <Badge tone="neutral">{s.paceWpm} wpm</Badge>
                </div>
              </Card>
            ))}
          </div>

          <Card className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium flex items-center gap-2">
                <TrendingUp size={14} className="text-[var(--violet)]" /> Improvement graph
              </p>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--line)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <Radar name="Session A" dataKey="A" stroke="var(--violet)" fill="var(--violet)" fillOpacity={0.35} />
                <Radar name="Session B" dataKey="B" stroke="var(--cyan)" fill="var(--cyan)" fillOpacity={0.25} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={14} className="text-amber-300" />
              <p className="text-sm font-medium">AI insight</p>
              <Badge tone="neutral" className="ml-auto">Placeholder — real LLM insight pending</Badge>
            </div>
            <p className="text-sm text-[var(--text)]">
              {b.confidence >= a.confidence
                ? "Confidence trended upward between these sessions — keep reinforcing whatever changed in your prep routine."
                : "Confidence dipped in the more recent session — consider reviewing what felt different this time."}
            </p>
          </Card>
        </>
      ) : null}
    </div>
  );
}

export default function SessionComparisonPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-6 py-10"><Skeleton className="h-64 w-full" /></div>}>
      <ComparisonView />
    </Suspense>
  );
}
