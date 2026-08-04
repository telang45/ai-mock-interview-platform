"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal, GitCompare, ArrowRight } from "lucide-react";
import { Card, Badge, Skeleton, Button, Input } from "@/components/ui";
import { EmptyState, ErrorState } from "@/components/StateViews";
import { fetchHistory } from "@/services/history";
import type { InterviewSession } from "@/types";

const DOMAINS = ["All", "Software Engineering", "Data Science", "Product Management"];

export default function InterviewHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("All");
  const [selected, setSelected] = useState<string[]>([]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHistory();
      setSessions(data);
    } catch {
      setError("Couldn't load your interview history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
// eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount pattern
    load();
  }, []);

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      const matchesDomain = domain === "All" || s.domain === domain;
      const matchesQuery =
        !query.trim() ||
        s.role.toLowerCase().includes(query.toLowerCase()) ||
        s.type.toLowerCase().includes(query.toLowerCase());
      return matchesDomain && matchesQuery;
    });
  }, [sessions, domain, query]);

  function toggleSelect(id: string) {
    setSelected((sel) =>
      sel.includes(id) ? sel.filter((s) => s !== id) : sel.length < 2 ? [...sel, id] : [sel[1], id]
    );
  }

  const canCompare = sessions.length >= 5 && selected.length === 2;

  return (
    <div className="mx-auto max-w-6xl px-6 md:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">
            Interview history
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {sessions.length >= 5
              ? "Select two sessions to compare their metrics."
              : `Complete ${Math.max(0, 5 - sessions.length)} more session${5 - sessions.length === 1 ? "" : "s"} to unlock comparisons.`}
          </p>
        </div>
        {sessions.length >= 5 && (
          <Link href={selected.length === 2 ? `/interview/compare?a=${selected[0]}&b=${selected[1]}` : "#"}>
            <Button size="md" disabled={!canCompare}>
              <GitCompare size={16} /> Compare selected
            </Button>
          </Link>
        )}
      </div>

      {/* filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <Input
            placeholder="Search by role or interview type…"
            className="pl-11"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto">
          <SlidersHorizontal size={14} className="text-[var(--muted)] shrink-0" />
          {DOMAINS.map((d) => (
            <button
              key={d}
              onClick={() => setDomain(d)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs border transition-colors ${
                domain === d
                  ? "bg-[var(--violet)] text-white border-[var(--violet)]"
                  : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={load} className="mb-6" />}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-2/3 mb-3" />
              <Skeleton className="h-3 w-1/2 mb-4" />
              <Skeleton className="h-10 w-full" />
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No sessions found"
          description="Try a different search term or domain filter, or start a new interview."
          action={
            <Link href="/interview/setup">
              <Button size="sm">Start New Interview <ArrowRight size={14} /></Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s, i) => {
            const isSelected = selected.includes(s.id);
            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card
                  glow
                  onClick={() => sessions.length >= 5 && toggleSelect(s.id)}
                  className={`cursor-pointer transition-all ${
                    isSelected ? "border-[var(--violet)] bg-[var(--violet)]/5" : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-display font-semibold text-sm text-[var(--text)]">{s.role}</p>
                    <div className="h-9 w-9 rounded-full bg-[var(--surface-2)] flex items-center justify-center font-mono-data text-xs text-[var(--violet)]">
                      {s.score}
                    </div>
                  </div>
                  <p className="text-xs text-[var(--muted)] mb-3">
                    {s.domain} · {s.type} · {s.date}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="violet">Confidence {s.confidence}%</Badge>
                    <Badge tone="warning">{s.fillerWords} fillers</Badge>
                    <Badge tone="cyan">{s.paceWpm} wpm</Badge>
                  </div>
                  <Link
                    href="/interview/report"
                    onClick={(e) => e.stopPropagation()}
                    className="mt-4 inline-block text-xs text-[var(--violet)] hover:underline"
                  >
                    View full report →
                  </Link>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
