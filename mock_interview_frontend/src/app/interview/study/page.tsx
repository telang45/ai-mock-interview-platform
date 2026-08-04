"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Clock, ListChecks } from "lucide-react";
import { Button, Card, Skeleton } from "@/components/ui";
import { PulseBar } from "@/components/PulseBar";
import { ErrorState } from "@/components/StateViews";
import { useStore } from "@/store/useStore";
import { createSession } from "@/services/interview";

const COUNTDOWN_SECONDS = 15;

export default function StudyScreenPage() {
  const router = useRouter();
  const config = useStore((s) => s.interviewConfig);
  const mode = useStore((s) => s.interviewMode);
  const customQuestions = useStore((s) => s.customQuestions);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await createSession({ config, mode, questions: customQuestions });
      setQuestions(res.questions);
    } catch {
      setError("Couldn't prepare your questions. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
// eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount pattern
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loading || error) return;
    if (countdown <= 0) return;
    const id = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(id);
  }, [loading, error, countdown]);

  return (
    <div className="mx-auto max-w-3xl px-6 md:px-8 py-12">
      <PulseBar bars={7} seed={8} height={20} className="mb-6" />
      <h1 className="font-display text-3xl font-semibold tracking-tight mb-2">
        Study screen
      </h1>
      <p className="text-sm text-[var(--muted)] mb-8">
        Skim these before you start — the interview begins when you&apos;re ready.
      </p>

      {error ? (
        <ErrorState message={error} onRetry={load} className="mb-8" />
      ) : (
        <Card className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <ListChecks size={16} className="text-[var(--violet)]" />
            <p className="text-sm font-medium">
              {config.domain} · {config.type} ({loading ? "…" : questions.length} questions)
            </p>
          </div>
          <div className="flex flex-col divide-y divide-[var(--line)]">
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="py-3">
                    <Skeleton className="h-4 w-5/6" />
                  </div>
                ))
              : questions.map((q, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="py-3 flex gap-3"
                  >
                    <span className="text-xs font-mono-data text-[var(--muted)] w-5 shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-sm text-[var(--text)]">{q}</span>
                  </motion.div>
                ))}
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <Clock size={14} />
          {countdown > 0 ? `Starting automatically in ${countdown}s` : "Ready when you are"}
        </div>
        <Button size="lg" disabled={loading || !!error} onClick={() => router.push("/interview/session")}>
          Start Interview <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
}
