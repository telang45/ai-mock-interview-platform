"use client";

import { motion } from "framer-motion";
import { AlertTriangle, WifiOff, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Generic error state with a retry action. Used across dashboard/history/etc. */
export function ErrorState({
  message = "Something went wrong while loading this.",
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-6 py-10 text-center",
        className
      )}
    >
      <AlertTriangle size={22} className="text-rose-400" />
      <p className="text-sm text-[var(--text)]">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </Button>
      )}
    </motion.div>
  );
}

/** Empty state for lists (history, questions, comparisons) with an optional CTA. */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--line)] px-6 py-12 text-center",
        className
      )}
    >
      <Inbox size={22} className="text-[var(--muted)]" />
      <p className="text-sm font-medium text-[var(--text)]">{title}</p>
      {description && <p className="text-xs text-[var(--muted)] max-w-xs">{description}</p>}
      {action}
    </div>
  );
}

/** Offline banner — shown when navigator.onLine flips false. */
export function OfflineBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-0 inset-x-0 z-[90] bg-amber-500/90 text-black text-xs font-medium py-2 flex items-center justify-center gap-2"
    >
      <WifiOff size={13} /> You&apos;re offline — some data may be out of date.
    </motion.div>
  );
}
