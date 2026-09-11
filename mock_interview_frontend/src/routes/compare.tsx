import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  checkComparisonEligibility,
  compareSessions,
  getHistory,
  getUserId,
  type ComparisonResult,
  type EligibilityResponse,
  type HistorySession,
} from "@/lib/api";

export const Route = createFileRoute("/compare")(  {
  head: () => ({
    meta: [
      { title: "Compare Sessions — InterviewLens" },
      { name: "description", content: "Compare two mock interview sessions side by side and see what improved." },
      { property: "og:title", content: "Compare Sessions — InterviewLens" },
      { property: "og:description", content: "Side-by-side metrics and coaching insight across two sessions." },
    ],
  }),
  component: ComparePage,
});

function ComparePage() {
  const navigate = useNavigate();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<HistorySession[]>([]);
  const [eligibility, setEligibility] = useState<EligibilityResponse>({ eligible: false, completed_session_count: 0 });
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    if (!getUserId()) {
      navigate({ to: "/" });
      return;
    }
    Promise.all([
      getHistory().then((data) => data.sessions.filter((s) => s.status === "completed")),
      checkComparisonEligibility(),
    ])
      .then(([completedSessions, elig]) => {
        setCompleted(completedSessions);
        setEligibility(elig);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [navigate]);

  async function run() {
    setError(null);
    if (!a || !b || a === b) {
      setError("Pick two different completed sessions.");
      return;
    }
    setComparing(true);
    try {
      const res = await compareSessions(a, b);
      setResult(res);
    } catch {
      setError("Both sessions must be completed to compare.");
    } finally {
      setComparing(false);
    }
  }

  const label = (id: number | string) => {
    const s = completed.find((x) => String(x.session_id) === String(id));
    return s ? `${s.domain ?? "—"} — ${new Date(s.started_at).toLocaleDateString()}` : String(id);
  };

  if (loading) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold text-foreground">Compare sessions</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {eligibility.completed_session_count} completed session(s) available.
      </p>

      <div className="mt-6 card-soft flex flex-wrap items-end gap-4 p-6">
        <Picker label="Session A" value={a} onChange={setA} options={completed} />
        <Picker label="Session B" value={b} onChange={setB} options={completed} />
        <button
          onClick={run}
          disabled={!eligibility.eligible || comparing}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {comparing ? "Comparing…" : "Compare"}
        </button>
      </div>
      {!eligibility.eligible && (
        <p className="mt-3 text-sm text-muted-foreground">
          Complete at least two interviews to unlock comparison.
        </p>
      )}
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      {result && (
        <>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              { metrics: result.session_a_metrics, label: "A" },
              { metrics: result.session_b_metrics, label: "B" },
            ].map(({ metrics: m, label: lbl }) => (
              <div key={lbl} className="card-soft p-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Session {lbl}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-foreground">
                  {lbl === "A" ? label(a) : label(b)}
                </h2>
                <dl className="mt-4 space-y-2 text-sm">
                  <Row k="Average pace" v={`${m.avg_pace_wpm ?? 0} wpm`} />
                  <Row k="Filler words" v={String(m.total_filler_count ?? 0)} />
                  <Row k="Average confidence" v={`${Math.round((m.avg_confidence_score ?? 0) > 1 ? (m.avg_confidence_score ?? 0) : (m.avg_confidence_score ?? 0) * 100)}%`} />
                  <Row k="Pauses" v={String(m.total_pause_count ?? 0)} />
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-6 card-soft border-primary/30 bg-primary-soft p-6">
            <div className="flex items-center gap-2 text-primary">
              <Sparkles className="size-4" />
              <h2 className="text-sm font-semibold">Coaching insight</h2>
            </div>
            <p className="mt-2 text-sm text-foreground">{result.llm_insight}</p>
          </div>
        </>
      )}
    </AppShell>
  );
}

function Picker({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: HistorySession[];
}) {
  return (
    <label className="block min-w-56 flex-1">
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm"
      >
        <option value="">Select a session…</option>
        {options.map((s) => (
          <option key={s.session_id} value={String(s.session_id)}>
            {s.domain ?? "—"} — {new Date(s.started_at).toLocaleDateString()}
          </option>
        ))}
      </select>
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-border pb-2 last:border-0">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="font-medium text-foreground">{v}</dd>
    </div>
  );
}
