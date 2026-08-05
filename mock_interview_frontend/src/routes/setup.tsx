import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createSession, DOMAINS, getUserId, type Mode } from "@/lib/api";

export const Route = createFileRoute("/setup")(  {
  head: () => ({
    meta: [
      { title: "Interview Setup — InterviewLens" },
      { name: "description", content: "Choose a domain and interview mode before starting your live mock interview." },
      { property: "og:title", content: "Interview Setup — InterviewLens" },
      { property: "og:description", content: "Configure your mock interview: domain, mode and questions." },
    ],
  }),
  component: SetupPage,
});

const MODES: { id: Mode; title: string; desc: string }[] = [
  { id: "user_provided", title: "My Own Questions", desc: "Paste the questions you want to rehearse — one per line." },
  { id: "scripted_bank", title: "System Bank", desc: "We pick curated questions from your chosen domain." },
  { id: "live_adaptive", title: "Live Adaptive", desc: "Follow-up questions adapt to what you actually said." },
];

function SetupPage() {
  const navigate = useNavigate();
  const [domain, setDomain] = useState(DOMAINS[0] ?? "General / Behavioral");
  const [mode, setMode] = useState<Mode>("scripted_bank");
  const [questions, setQuestions] = useState("");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getUserId()) navigate({ to: "/" });
  }, [navigate]);

  async function begin() {
    setLoading(true);
    setError(null);
    try {
      const res = await createSession({
        mode,
        domain,
        questions: mode === "user_provided" ? questions.split("\n") : undefined,
        question_count: mode === "scripted_bank" ? count : undefined,
      });
      navigate({ to: "/interview/$sessionId", params: { sessionId: String(res.session_id) } });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create session.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold text-foreground">Set up your interview</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your camera and microphone start when you begin answering, and stop the moment you finish.
      </p>

      <div className="mt-6 card-soft max-w-3xl p-6">
        <label className="block max-w-sm">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Domain</span>
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/40"
          >
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <p className="mb-3 mt-6 text-sm font-medium text-foreground">Interview mode</p>
        <div className="grid gap-3 md:grid-cols-3">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                mode === m.id
                  ? "border-primary bg-primary-soft"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <span className="block text-sm font-semibold text-foreground">{m.title}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{m.desc}</span>
            </button>
          ))}
        </div>

        {mode === "user_provided" && (
          <label className="mt-6 block">
            <span className="mb-1.5 block text-sm font-medium text-foreground">Your questions (one per line)</span>
            <textarea
              rows={6}
              value={questions}
              onChange={(e) => setQuestions(e.target.value)}
              placeholder={"Tell me about yourself.\nWhy this role?"}
              className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/40"
            />
          </label>
        )}

        {mode === "scripted_bank" && (
          <label className="mt-6 block max-w-[180px]">
            <span className="mb-1.5 block text-sm font-medium text-foreground">Number of questions</span>
            <input
              type="number"
              min={1}
              max={6}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/40"
            />
          </label>
        )}

        {mode === "live_adaptive" && (
          <p className="mt-6 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
            We start with one opening question and generate follow-ups from your spoken answer. The
            transcript is used only in the moment and never stored.
          </p>
        )}

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        <button
          onClick={begin}
          disabled={loading}
          className="mt-8 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? "Starting…" : "Begin Interview"}
        </button>
      </div>
    </AppShell>
  );
}
