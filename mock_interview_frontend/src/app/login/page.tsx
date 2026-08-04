"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Lock, ArrowRight, Loader2, User, AlertCircle } from "lucide-react";
import { Button, Input, Card } from "@/components/ui";
import { PulseBar } from "@/components/PulseBar";
import { useStore } from "@/store/useStore";
import { loginUser, registerUser, persistSession } from "@/services/auth";
import { ApiError } from "@/services/config";

const schema = z.object({
  name: z.string().optional(),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const router = useRouter();
  const pushToast = useStore((s) => s.pushToast);
  const setAuthUser = useStore((s) => s.setAuthUser);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setFormError(null);

    if (mode === "forgot") {
      setLoading(true);
      await new Promise((r) => setTimeout(r, 700));
      setLoading(false);
      pushToast({
        title: "Reset link sent",
        description: `Check ${values.email} for instructions.`,
        variant: "success",
      });
      return;
    }

    setLoading(true);
    try {
      const auth =
        mode === "signup"
          ? await registerUser({
              name: values.name || values.email.split("@")[0],
              email: values.email,
              password: values.password,
            })
          : await loginUser({ email: values.email, password: values.password });

      persistSession(auth);
      setAuthUser(auth.user);

      pushToast({
        title: mode === "signup" ? "Account created" : "Welcome back",
        description: "Redirecting to your dashboard…",
        variant: "success",
      });
      router.push("/dashboard");
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
      setFormError(message);
      pushToast({ title: "Sign-in failed", description: message, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] grid grid-cols-1 lg:grid-cols-2">
      {/* Left: form */}
      <div className="flex items-center justify-center px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-sm"
        >
          <PulseBar bars={6} seed={4} height={20} className="mb-6" />
          <h1 className="font-display text-3xl font-semibold tracking-tight mb-2">
            {mode === "signup"
              ? "Create your account"
              : mode === "forgot"
              ? "Reset your password"
              : "Welcome back"}
          </h1>
          <p className="text-sm text-[var(--muted)] mb-8">
            {mode === "signup"
              ? "Start practicing in under a minute."
              : mode === "forgot"
              ? "We&apos;ll email you a reset link."
              : "Sign in to continue your prep streak."}
          </p>

          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.25 }}
              onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col gap-4"
            >
              {mode === "signup" && (
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />
                  <Input type="text" placeholder="Full name" className="pl-11" {...register("name")} />
                </div>
              )}

              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />
                <Input
                  type="email"
                  placeholder="you@example.com"
                  className="pl-11"
                  error={errors.email?.message}
                  {...register("email")}
                />
              </div>

              {mode !== "forgot" && (
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />
                  <Input
                    type="password"
                    placeholder="••••••••"
                    className="pl-11"
                    error={errors.password?.message}
                    {...register("password")}
                  />
                </div>
              )}

              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="self-end text-xs text-[var(--muted)] hover:text-[var(--violet)] transition-colors"
                >
                  Forgot password?
                </button>
              )}

              <Button type="submit" size="lg" className="mt-2 w-full" disabled={loading}>
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    {mode === "signup"
                      ? "Create account"
                      : mode === "forgot"
                      ? "Send reset link"
                      : "Sign in"}
                    <ArrowRight size={16} />
                  </>
                )}
              </Button>
            </motion.form>
          </AnimatePresence>

          {mode !== "forgot" && (
            <>
              <div className="flex items-center gap-3 my-6">
                <div className="h-px flex-1 bg-[var(--line)]" />
                <span className="text-xs text-[var(--muted)]">or</span>
                <div className="h-px flex-1 bg-[var(--line)]" />
              </div>

              <button
                onClick={() =>
                  pushToast({
                    title: "Google sign-in",
                    description: "Connect Google OAuth in your auth service.",
                    variant: "info",
                  })
                }
                className="w-full h-12 rounded-xl border border-[var(--line)] flex items-center justify-center gap-3 text-sm font-medium text-[var(--text)] hover:border-[var(--violet)]/50 transition-colors"
              >
                <GoogleIcon /> Continue with Google
              </button>
            </>
          )}

          <p className="mt-8 text-center text-sm text-[var(--muted)]">
            {mode === "login" ? (
              <>
                New here?{" "}
                <button
                  onClick={() => setMode("signup")}
                  className="text-[var(--violet)] font-medium hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => setMode("login")}
                  className="text-[var(--violet)] font-medium hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </motion.div>
      </div>

      {/* Right: visual panel */}
      <div className="hidden lg:flex relative items-center justify-center bg-[var(--surface)] border-l border-[var(--line)] overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-40" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(500px circle at 70% 30%, rgba(108,92,231,0.22), transparent 60%)",
          }}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 w-[420px]"
        >
          <Card glow className="p-8">
            <p className="text-xs text-[var(--muted)] mb-1">Live session preview</p>
            <p className="font-display text-xl font-semibold mb-6">
              &ldquo;Tell me about a time you led under pressure.&rdquo;
            </p>
            <PulseBar bars={30} seed={9} height={64} />
            <div className="mt-6 flex gap-2">
              <span className="text-xs rounded-full bg-emerald-400/10 text-emerald-300 border border-emerald-400/20 px-3 py-1">
                Confidence 84%
              </span>
              <span className="text-xs rounded-full bg-[var(--cyan)]/10 text-cyan-300 border border-[var(--cyan)]/30 px-3 py-1">
                Eye contact 91%
              </span>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.19 3.32v2.77h3.55c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.55-2.77c-.98.66-2.24 1.06-3.73 1.06-2.87 0-5.3-1.94-6.16-4.53H2.18v2.85A11 11 0 0012 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 010-4.2V7.05H2.18a11 11 0 000 9.9l3.66-2.85z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 00-9.82 6.05l3.66 2.85C6.7 7.32 9.13 5.38 12 5.38z"
      />
    </svg>
  );
}
