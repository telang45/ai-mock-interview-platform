"use client";

import { motion } from "framer-motion";
import { seededWave } from "@/lib/utils";

interface PulseBarProps {
  bars?: number;
  seed?: number;
  className?: string;
  color?: "violet" | "cyan" | "mixed";
  live?: boolean;
  height?: number;
}

/**
 * The Pulse Bar is this product's signature element: a live voice/confidence
 * waveform. It appears in the nav mark, the hero, dashboard cards, and the
 * interview HUD — always the same shape language, tying "AI is listening"
 * to every surface of the product.
 */
export function PulseBar({
  bars = 24,
  seed = 7,
  className,
  color = "mixed",
  live = true,
  height = 40,
}: PulseBarProps) {
  const heights = seededWave(bars, seed);

  return (
    <div
      className={className}
      style={{ display: "flex", alignItems: "flex-end", gap: 3, height }}
      aria-hidden="true"
    >
      {heights.map((h, i) => {
        const grad =
          color === "violet"
            ? "var(--violet)"
            : color === "cyan"
            ? "var(--cyan)"
            : i % 2 === 0
            ? "var(--violet)"
            : "var(--cyan)";
        return (
          <motion.span
            key={i}
            style={{
              width: 3,
              borderRadius: 2,
              background: grad,
              display: "block",
              transformOrigin: "bottom",
            }}
            initial={{ height: `${h * 100}%`, opacity: 0.5 }}
            animate={
              live
                ? {
                    height: [
                      `${h * 100}%`,
                      `${Math.max(0.12, 1 - h) * 100}%`,
                      `${h * 100}%`,
                    ],
                    opacity: [0.6, 1, 0.6],
                  }
                : { height: `${h * 100}%`, opacity: 0.8 }
            }
            transition={{
              duration: 1.1 + (i % 5) * 0.15,
              repeat: live ? Infinity : 0,
              ease: "easeInOut",
              delay: i * 0.03,
            }}
          />
        );
      })}
    </div>
  );
}
