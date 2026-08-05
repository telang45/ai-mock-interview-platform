import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mic } from "lucide-react";
import { getUserId, login, register } from "@/lib/api";

export const Route = createFileRoute("/")(  {
  head: () => ({
    meta: [
      { title: "InterviewLens — AI Mock Interview Coaching" },
      {
        name: "description",
        content:
          "Practise interviews with live camera, real-time transcription and instant delivery and content coaching.",
      },
      { property: "og:title", content: "InterviewLens — AI Mock Interview Coaching" },
      {
        property: "og:description",
        content: "Live mock interviews with real-time speech analysis and per-answer coaching.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getUserId()) navigate({ to: "/dashboard" });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim() || (tab === "register" && !name.trim())) {
      setError("Please fill in every field.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (tab === "register") await register(email.trim(), password, name.trim());
      else await login(email.trim(), password);
      navigate({ to: "/dashboard" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground/15">
            <Mic className="size-5" />
          </span>
          InterviewLens
        </div>
        <div className="space-y-5">
          <h1 className="text-4xl font-semibold leading-tight">
            Practise interviews the way they actually happen.
          </h1>
          <p className="max-w-md text-primary-foreground/80">
            Live camera, real-time transcription, and instant feedback on pace, filler words,
            pauses and the substance of what you said.
          </p>
          <ul className="space-y-2 text-sm text-primary-foreground/80">
            <li>• Three interview modes, including live adaptive follow-ups</li>
            <li>• Delivery and content coaching after every answer</li>
            <li>• Progress charts and session comparison</li>
          </ul>
        </div>
        <p className="text-xs text-primary-foreground/60">Transcripts are never stored.</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md card-soft p-8">
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            {(["login", "register"] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTab(t);
                  setError(null);
                }}
                className={`rounded-md py-2 text-sm font-medium capitalize transition-colors ${
                  tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <h2 className="text-xl font-semibold text-foreground">
            {tab === "login" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {tab === "login"
              ? "Sign in to continue your interview practice."
              : "Start practising in under a minute."}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {tab === "register" && (
              <Field label="Full name" value={name} onChange={setName} placeholder="Jane Doe" />
            )}
            <Field
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="jane@example.com"
            />
            <Field
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? "Please wait…" : tab === "login" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40"
      />
    </label>
  );
}
