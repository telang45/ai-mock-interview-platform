"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Smile, Meh, Frown, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui";

export type ExpressionLabel = "Neutral" | "Confident" | "Nervous" | "Confused";

const EXPRESSION_META: Record<
  ExpressionLabel,
  { icon: typeof Smile; tone: "neutral" | "success" | "warning" | "violet" }
> = {
  Neutral: { icon: Meh, tone: "neutral" },
  Confident: { icon: Smile, tone: "success" },
  Nervous: { icon: Frown, tone: "warning" },
  Confused: { icon: HelpCircle, tone: "violet" },
};

/**
 * Facial expression indicator.
 *
 * This is intentionally decoupled from any inference engine: it accepts an
 * optional `predict` callback returning an ExpressionLabel. When omitted, it
 * cycles through demo classifications so the UI can be reviewed today.
 *
 * To wire real predictions later (e.g. face-api.js), pass a `predict`
 * function that reads a video/canvas frame and returns a label — no other
 * changes to this component are required.
 */
export function FacialExpression({
  active = true,
  predict,
  intervalMs = 4000,
}: {
  active?: boolean;
  predict?: () => ExpressionLabel;
  intervalMs?: number;
}) {
  const [label, setLabel] = useState<ExpressionLabel>("Neutral");

  useEffect(() => {
    if (!active) return;
    const demoSequence: ExpressionLabel[] = ["Neutral", "Confident", "Confident", "Nervous", "Confident", "Confused"];
    let i = 0;
    const id = setInterval(() => {
      if (predict) {
        setLabel(predict());
      } else {
        i = (i + 1) % demoSequence.length;
        setLabel(demoSequence[i]);
      }
    }, intervalMs);
    return () => clearInterval(id);
  }, [active, predict, intervalMs]);

  const meta = EXPRESSION_META[label];

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={label}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.2 }}
      >
        <Badge tone={meta.tone} className="bg-black/40 backdrop-blur-sm border-white/10">
          <meta.icon size={11} /> {label}
          {!predict && (
            <span className="ml-1 text-[9px] opacity-60" title="Demo classification — not a real prediction">
              demo
            </span>
          )}
        </Badge>
      </motion.div>
    </AnimatePresence>
  );
}
