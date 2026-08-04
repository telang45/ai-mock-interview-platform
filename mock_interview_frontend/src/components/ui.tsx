"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { useStore } from "@/store/useStore";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

/* ---------------------------- Button ---------------------------- */

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-tight transition-colors duration-200 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ink)]",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--violet)] text-white hover:bg-[var(--violet-hi)] shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_8px_30px_-8px_rgba(108,92,231,0.6)]",
        secondary:
          "bg-[var(--surface-2)] text-[var(--text)] border border-[var(--line)] hover:border-[var(--violet)]/60",
        ghost: "text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/5",
        outline:
          "border border-[var(--line)] text-[var(--text)] hover:border-[var(--cyan)]/60 hover:text-[var(--cyan)]",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-6 text-sm",
        lg: "h-14 px-8 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  magnetic?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, magnetic, children, ...props }, ref) => {
    const localRef = React.useRef<HTMLButtonElement>(null);
    const [pos, setPos] = React.useState({ x: 0, y: 0 });

    function onMouseMove(e: React.MouseEvent<HTMLButtonElement>) {
      if (!magnetic || !localRef.current) return;
      const r = localRef.current.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25;
      const y = (e.clientY - r.top - r.height / 2) * 0.35;
      setPos({ x, y });
    }
    function onLeave() {
      setPos({ x: 0, y: 0 });
    }

    return (
      <motion.button
        ref={(node) => {
          localRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
        }}
        animate={{ x: pos.x, y: pos.y }}
        transition={{ type: "spring", stiffness: 200, damping: 14, mass: 0.4 }}
        onMouseMove={onMouseMove}
        onMouseLeave={onLeave}
        className={cn(buttonVariants({ variant, size }), className)}
        {...(props as React.ComponentProps<typeof motion.button>)}
      >
        {children}
      </motion.button>
    );
  }
);
Button.displayName = "Button";

/* ---------------------------- Card ---------------------------- */

export function Card({
  className,
  glow = false,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { glow?: boolean }) {
  return (
    <div
      className={cn(
        "group relative rounded-2xl border border-[var(--line)] bg-[var(--surface)]/80 backdrop-blur-sm p-6",
        "transition-all duration-300 hover:border-[var(--violet)]/40",
        glow &&
          "hover:shadow-[0_0_40px_-12px_rgba(108,92,231,0.55)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* ---------------------------- Badge ---------------------------- */

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-tight border",
  {
    variants: {
      tone: {
        neutral: "bg-white/5 text-[var(--muted)] border-[var(--line)]",
        success: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
        warning: "bg-amber-400/10 text-amber-300 border-amber-400/20",
        violet: "bg-[var(--violet)]/10 text-violet-300 border-[var(--violet)]/30",
        cyan: "bg-[var(--cyan)]/10 text-cyan-300 border-[var(--cyan)]/30",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
);
export function Badge({
  className,
  tone,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

/* ---------------------------- Input ---------------------------- */

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { error?: string }
>(({ className, error, ...props }, ref) => (
  <div className="w-full">
    <input
      ref={ref}
      className={cn(
        "w-full h-12 rounded-xl bg-[var(--surface-2)] border border-[var(--line)] px-4 text-sm text-[var(--text)]",
        "placeholder:text-[var(--muted)] outline-none transition-colors duration-200",
        "focus:border-[var(--violet)] focus:ring-1 focus:ring-[var(--violet)]",
        error && "border-rose-500/60 focus:border-rose-500 focus:ring-rose-500",
        className
      )}
      {...props}
    />
    {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
  </div>
));
Input.displayName = "Input";

/* ---------------------------- Progress Ring ---------------------------- */

export function ProgressRing({
  value,
  size = 120,
  stroke = 10,
  label,
  sub,
  color = "var(--violet)",
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  sub?: string;
  color?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [animated, setAnimated] = React.useState(0);

  React.useEffect(() => {
    const t = setTimeout(() => setAnimated(value), 100);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (animated / 100) * c }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-semibold text-[var(--text)]">{Math.round(value)}</span>
        {sub && <span className="text-[10px] text-[var(--muted)] mt-0.5">{sub}</span>}
      </div>
      {label && (
        <span className="absolute -bottom-6 text-xs text-[var(--muted)] whitespace-nowrap">{label}</span>
      )}
    </div>
  );
}

/* ---------------------------- Skeleton ---------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg bg-[var(--surface-2)]",
        className
      )}
    >
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)",
        }}
        animate={{ x: ["-100%", "100%"] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
      />
    </div>
  );
}

/* ---------------------------- Toaster ---------------------------- */

const toastIcon = {
  success: <CheckCircle2 size={18} className="text-emerald-400" />,
  error: <AlertTriangle size={18} className="text-rose-400" />,
  info: <Info size={18} className="text-cyan-400" />,
};

export function Toaster() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-[320px]">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="rounded-xl border border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md p-4 shadow-2xl flex items-start gap-3"
          >
            {toastIcon[t.variant ?? "info"]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--text)]">{t.title}</p>
              {t.description && (
                <p className="text-xs text-[var(--muted)] mt-0.5">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="text-[var(--muted)] hover:text-[var(--text)]"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
