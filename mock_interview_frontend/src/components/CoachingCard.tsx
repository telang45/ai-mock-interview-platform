"use client";

import { motion } from "framer-motion";
import { CheckCircle2, TrendingUp, Gauge, MessageSquareWarning, ArrowRight, Sparkles } from "lucide-react";
import { Card, Badge, Skeleton, Button } from "@/components/ui";
import type { CoachingFeedback } from "@/types";
import { useEffect, useRef, useCallback } from "react";

export function CoachingCard({
  feedback,
  loading,
  onNext,
}: {
  feedback: CoachingFeedback | null;
  loading: boolean;
  onNext?: () => void;
}) {
  // Prevent sound from playing more than once per feedback load
  const hasPlayedSound = useRef(false);

  const playNotificationSound = useCallback(() => {
    try {
      const audio = new Audio('/notification.mp3');
      audio.play().catch(() => {});
    } catch (_) {
      // Silently fail if audio can't play (e.g., autoplay blocked)
    }
  }, []);

  // Play sound when feedback appears
  useEffect(() => {
    if (!loading && feedback && !hasPlayedSound.current) {
      hasPlayedSound.current = true;
      playNotificationSound();
    }
    // Reset when feedback becomes null/loading again (optional)
    if (!feedback || loading) {
      hasPlayedSound.current = false;
    }
  }, [feedback, loading, playNotificationSound]);

  const handleContinue = useCallback(() => {
    playNotificationSound(); // click feedback
    onNext?.();
  }, [onNext, playNotificationSound]);

  return (
    <Card glow className="relative overflow-hidden">
      <div className="flex items-center gap-2 mb-5">
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[var(--violet)] to-[var(--cyan)] flex items-center justify-center">
          <Sparkles size={14} className="text-white" />
        </div>
        <p className="font-display font-semibold">Coaching feedback</p>
        <Badge tone="violet" className="ml-auto">AI generated</Badge>
      </div>

      {loading || !feedback ? (
        <div className="space-y-3">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat icon={Gauge} label="Delivery" value={`${feedback.deliveryScore}`} />
            <Stat icon={TrendingUp} label="Confidence" value={`${feedback.confidence}%`} />
            <Stat icon={MessageSquareWarning} label="Fillers" value={`${feedback.fillerWords}`} />
            <Stat icon={Gauge} label="Pace" value={`${feedback.paceWpm} wpm`} />
          </div>

          <div>
            <p className="text-xs font-medium text-emerald-300 mb-2 flex items-center gap-1.5">
              <CheckCircle2 size={13} /> Strengths
            </p>
            <ul className="space-y-1.5">
              {feedback.strengths.map((s: string) => (
                <li key={s} className="text-sm text-[var(--text)] pl-4 relative before:content-['•'] before:absolute before:left-0 before:text-emerald-400">
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-medium text-amber-300 mb-2 flex items-center gap-1.5">
              <TrendingUp size={13} /> Improvements
            </p>
            <ul className="space-y-1.5">
              {feedback.improvements.map((s: string) => (
                <li key={s} className="text-sm text-[var(--text)] pl-4 relative before:content-['•'] before:absolute before:left-0 before:text-amber-400">
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[var(--surface-2)] px-4 py-3 flex items-center justify-between gap-3">
            <p className="text-xs text-[var(--muted)]">
              <span className="text-[var(--text)] font-medium">Next step: </span>
              {feedback.nextAction}
            </p>
            {onNext && (
              <Button size="sm" onClick={handleContinue}>
                Continue <ArrowRight size={14} />
              </Button>
            )}
          </div>
        </motion.div>
      )}
    </Card>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Gauge; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] px-3 py-2.5 flex flex-col gap-1">
      <span className="flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
        <Icon size={11} /> {label}
      </span>
      <span className="font-mono-data text-sm text-[var(--text)]">{value}</span>
    </div>
  );
}