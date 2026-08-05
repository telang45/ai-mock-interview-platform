import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  DOMAINS,
  getHistory,
  getSessionDetail,
  getUserId,
  type HistorySession,
  type HistorySessionDetail,
} from "@/lib/api";

export const Route = createFileRoute("/history")(  {
  head: () => ({
    meta: [
      { title: "Interview History — InterviewLens" },
      { name: "description", content: "Browse every past mock interview with per-question delivery and content analysis." },
      { property: "og:title", content: "Interview History — InterviewLens" },
      { property: "og:description", content: "Review past sessions and their analysis." },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const navigate = useNavigate();
  const [domain, setDomain] = useState<string>("all");
  const [selected, setSelected] = useState<number | null>(null);
  const [sessions, setSessions] = useState<HistorySession[]>([]);
  const [detail, setDetail] = useState<HistorySessionDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getUserId()) {
      navigate({ to: "/" });
      return;
    }
    setLoading(true);
    getHistory(domain !== "all" ? { domain } : undefined)
      .then((data) => setSessions(data.sessions))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [navigate, domain]);

  useEffect(() => {
    if (selected == null) {
      setDetail(null);
      return;
    }
    getSessionDetail(selected).then(setDetail).catch(() => setDetail(null));
  }, [selected]);

  // Compute filler_count from filler_words dict
  const fillerCount = (fw: Record<string, number> | null | undefined) =>
    fw ? Object.values(fw).reduce((a, b) => a + b, 0) : 0;

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold text-foreground">Interview history</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Transcripts are never stored — only the analysis of how you spoke.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <select
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          className="rounded-lg border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="all">All domains</option>
          {DOMAINS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <ul className="space-y-3">
          {loading && (
            <li className="card-soft p-5 text-sm text-muted-foreground">Loading…</li>
          )}
          {!loading && sessions.length === 0 && (
            <li className="card-soft p-5 text-sm text-muted-foreground">No sessions yet.</li>
          )}
          {sessions.map((s) => (
            <li key={s.session_id}>
              <button
                onClick={() => setSelected(s.session_id)}
                className={`card-soft w-full p-4 text-left transition-colors ${
                  selected === s.session_id ? "border-primary bg-primary-soft" : "hover:bg-muted/50"
                }`}
              >
                <p className="text-sm font-semibold text-foreground">{s.domain ?? "—"}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {s.mode.replace("_", " ")} · {new Date(s.started_at).toLocaleString()}
                </p>
                <span
                  className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    s.status === "completed" ? "bg-success/15 text-success" : "bg-warning/20 text-warning"
                  }`}
                >
                  {s.status}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="card-soft p-6">
          {!detail ? (
            <p className="text-sm text-muted-foreground">Select a session to see its analysis.</p>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-foreground">{detail.domain ?? "—"}</h2>
              <p className="text-xs text-muted-foreground">{detail.mode.replace("_", " ")}</p>
              {detail.report && detail.report.summary_text && (
                <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm">{detail.report.summary_text}</p>
              )}
              <div className="mt-5 space-y-4">
                {detail.questions.filter((q) => q.analysis).length === 0 && (
                  <p className="text-sm text-muted-foreground">No answered questions in this session.</p>
                )}
                {detail.questions
                  .filter((q) => q.analysis)
                  .map((q, i) => (
                    <div key={q.id} className="rounded-xl border border-border p-4">
                      <p className="text-sm font-medium text-foreground">
                        {i + 1}. {q.question_text}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {q.analysis!.pace_wpm ?? 0} wpm · {fillerCount(q.analysis!.filler_words)} fillers ·{" "}
                        {q.analysis!.pause_count ?? 0} pauses ·{" "}
                        0% confidence
                      </p>
                      {q.analysis!.delivery_feedback && (
                        <ul className="mt-3 space-y-1 text-sm text-foreground">
                          {q.analysis!.delivery_feedback.map((d, j) => (
                            <li key={j}>• {d}</li>
                          ))}
                        </ul>
                      )}
                      {q.analysis!.content_feedback && (() => {
                        const cf = q.analysis!.content_feedback as Record<string, string>;
                        return (
                          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                            <p><span className="font-medium text-foreground">Say more: </span>{cf["what_to_say_more"] ?? ""}</p>
                            <p><span className="font-medium text-foreground">Avoid: </span>{cf["what_to_avoid"] ?? ""}</p>
                            <p><span className="font-medium text-foreground">Structure: </span>{cf["structural_tip"] ?? ""}</p>
                          </div>
                        );
                      })()}
                    </div>
                  ))}
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
