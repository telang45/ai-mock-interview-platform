import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, Radio, Video } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { analyzeTranscript } from "@/lib/analysis";
import { useCamera, useSpeechRecognition } from "@/hooks/useMediaSession";
import {
  endSession,
  getNextQuestion,
  getSessionDetail,
  getUserId,
  submitAnswer,
  type SessionReport,
  type HistorySessionDetail,
} from "@/lib/api";

export const Route = createFileRoute("/interview/$sessionId")(  {
  head: () => ({
    meta: [
      { title: "Live Interview — InterviewLens" },
      { name: "description", content: "Answer interview questions on camera with live transcription and instant coaching." },
      { property: "og:title", content: "Live Interview — InterviewLens" },
      { property: "og:description", content: "Live mock interview with real-time speech analysis." },
    ],
  }),
  component: InterviewPage,
});

interface LogEntry {
  question: string;
  delivery: string[];
  content: string;
  metrics: { pace: number; fillers: number; pauses: number; confidence: number };
}

function InterviewPage() {
  const { sessionId } = Route.useParams();
  const navigate = useNavigate();
  const camera = useCamera();
  const speech = useSpeechRecognition();

  const [question, setQuestion] = useState<{ question_id: number | string; text: string; order?: number } | null>(null);
  const [phase, setPhase] = useState<"idle" | "answering" | "feedback" | "done">("idle");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [feedback, setFeedback] = useState<LogEntry | null>(null);
  const [nextQ, setNextQ] = useState<{ question_id: number | string; text: string } | null>(null);
  const [report, setReport] = useState<SessionReport | null>(null);
  const startedAt = useRef<number>(0);
  const [elapsed, setElapsed] = useState(0);
  const [detail, setDetail] = useState<HistorySessionDetail | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualText, setManualText] = useState("");

  // Fetch session detail
  useEffect(() => {
    if (!getUserId()) {
      navigate({ to: "/" });
      return;
    }
    getSessionDetail(sessionId).then(setDetail).catch(() => {});
  }, [sessionId, navigate, log.length]);

  // Fetch first question
  useEffect(() => {
    if (!getUserId()) return;
    getNextQuestion(sessionId).then((q) => {
      if (q.question_id) setQuestion({ question_id: q.question_id, text: q.text ?? "", ...(q.question_order != null ? { order: q.question_order } : {}) });
      else setPhase("done");
    }).catch((err) => {
      setError(err instanceof Error ? err.message : "Failed to load interview questions.");
      setPhase("done");
    });
  }, [sessionId, navigate]);

  useEffect(() => {
    if (phase !== "answering") return;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [phase]);

  const startAnswering = useCallback(async () => {
    setFeedback(null);
    setError(null);
    setManualText("");
    // Start speech recognition synchronously within the click gesture.
    // SpeechRecognition.start() must run before any await, otherwise the
    // browser blocks it for lacking a user-activation context.
    speech.start();
    try {
      await camera.start();
    } catch {
      /* camera errors are surfaced via camera.error */
    }
    startedAt.current = Date.now();
    setElapsed(0);
    setPhase("answering");
  }, [camera, speech]);

  async function finishAnswer() {
    if (!question || submitting) return;
    setSubmitting(true);
    setError(null);
    const spoken = speech.stop();
    // If speech recognition captured nothing, fall back to manually typed text.
    const transcript = (spoken && spoken.trim()) || manualText.trim();
    camera.stop();
    const seconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    const local = analyzeTranscript(transcript, seconds);

    try {
      const res = await submitAnswer(sessionId, {
        question_id: question.question_id,
        ...local,
        answer_transcript: transcript,
      });

      const entry: LogEntry = {
        question: question.text,
        delivery: res.delivery_feedback,
        content: res.content_feedback ?? "",
        metrics: {
          pace: local.pace_wpm,
          fillers: Object.values(local.filler_words).reduce((a, b) => a + b, 0),
          pauses: local.pause_count,
          confidence: local.confidence_score,
        },
      };
      setLog((l) => [...l, entry]);
      setFeedback(entry);
      setManualText("");
      // A next question only exists when the backend returns a real question id.
      const nq = res.next_question;
      setNextQ(nq && nq.question_id != null ? { question_id: nq.question_id, text: nq.text ?? "" } : null);
      setPhase("feedback");
    } catch (err) {
      console.error("Failed to submit answer:", err);
      setError(err instanceof Error ? err.message : "Failed to submit answer. Please try again.");
      // Allow the user to retry instead of being stuck.
      setPhase("idle");
    } finally {
      setSubmitting(false);
    }
  }

  function startNext() {
    if (!nextQ) return;
    setQuestion(nextQ);
    setNextQ(null);
    setManualText("");
    void startAnswering();
  }

  async function finishInterview() {
    try {
      const res = await endSession(sessionId);
      setReport(res.report);
      setPhase("done");
    } catch (err) {
      console.error("Failed to end session:", err);
      setError(err instanceof Error ? err.message : "Failed to end session. Please try again.");
    }
  }

  // Normalize metrics_breakdown for the report display
  const metricsBreakdown: { question_text: string; pace_wpm: number; filler_count: number; pause_count: number; confidence_score: number }[] = (() => {
    if (!report?.metrics_breakdown) return [];
    if (Array.isArray(report.metrics_breakdown)) return report.metrics_breakdown;
    // Backend may return a dict with a "questions" key or similar
    const mb = report.metrics_breakdown as Record<string, unknown>;
    if (Array.isArray(mb["questions"])) return mb["questions"] as typeof metricsBreakdown;
    return [];
  })();

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-[30%_1fr]">
        {/* Sidebar */}
        <aside className="card-soft h-fit p-5">
          <h2 className="text-sm font-semibold text-foreground">Session</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {detail?.domain ?? "—"} · {(detail?.mode ?? "").replace("_", " ")}
          </p>

          <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Q&amp;A log
          </h3>
          <ol className="mt-3 space-y-3">
            {log.length === 0 && <li className="text-sm text-muted-foreground">No answers yet.</li>}
            {log.map((l, i) => (
              <li key={i} className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-sm font-medium text-foreground">
                  {i + 1}. {l.question}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {l.metrics.pace} wpm · {l.metrics.fillers} fillers · {l.metrics.pauses} pauses ·{" "}
                  {Math.round(l.metrics.confidence * 100)}% confidence
                </p>
              </li>
            ))}
          </ol>

          {question && phase !== "done" && (
            <div className="mt-5 rounded-lg bg-primary-soft p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Current</p>
              <p className="mt-1 text-sm text-foreground">{question.text}</p>
            </div>
          )}
        </aside>

        {/* Main */}
        <section className="space-y-5">
          {phase !== "done" && question && (
            <>
              <div className="card-soft overflow-hidden">
                <div className="relative aspect-video bg-foreground/90">
                  <video
                    ref={camera.videoRef}
                    muted
                    playsInline
                    className="size-full -scale-x-100 object-cover"
                  />
                  {!camera.active && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-primary-foreground/80">
                      <Video className="size-8" />
                      <p className="text-sm">Camera is off</p>
                    </div>
                  )}
                  {phase === "answering" && (
                    <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-destructive px-3 py-1 text-xs font-medium text-primary-foreground">
                      <Radio className="size-3.5" /> Recording · {elapsed}s
                    </span>
                  )}
                </div>
              </div>

              <div className="card-soft p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Question {question.order ?? log.length + 1}
                </p>
                <h1 className="mt-2 text-xl font-semibold text-foreground">{question.text}</h1>
              </div>

              <div className="card-soft p-5">
                <div className="flex items-center gap-2">
                  <Mic className={`size-4 ${speech.listening ? "text-destructive" : "text-muted-foreground"}`} />
                  <h2 className="text-sm font-semibold text-foreground">Live transcription</h2>
                </div>
                {!speech.supported && (
                  <p className="mt-2 text-sm text-destructive">
                    Your browser does not support the Web Speech API. Try Chrome or Edge.
                  </p>
                )}
                {camera.error && <p className="mt-2 text-sm text-destructive">{camera.error}</p>}
                {speech.error && <p className="mt-2 text-sm text-destructive">{speech.error}</p>}
                {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
                <p className="mt-3 min-h-24 whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-sm leading-relaxed text-foreground">
                  {speech.transcript}
                  <span className="text-muted-foreground">{speech.interim}</span>
                  {!speech.transcript && !speech.interim && (
                    <span className="text-muted-foreground">
                      {phase === "answering" ? "Listening… start speaking." : "Transcript appears here while you answer."}
                    </span>
                  )}
                </p>

                {phase === "answering" && (
                  <div className="mt-3">
                    <label className="text-xs font-medium text-muted-foreground">
                      Speech not capturing? Type or paste your answer here (used if empty above):
                    </label>
                    <textarea
                      value={manualText}
                      onChange={(e) => setManualText(e.target.value)}
                      rows={3}
                      placeholder="e.g. I led a cross-functional team that shipped the feature two weeks early, improving retention by 12%."
                      className="mt-1 w-full resize-none rounded-lg border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-primary"
                    />
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-3">
                  {phase === "idle" && (
                    <button
                      onClick={startAnswering}
                      className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      Start Answering
                    </button>
                  )}
                  {phase === "answering" && (
                    <button
                      onClick={finishAnswer}
                      disabled={submitting}
                      className="rounded-lg bg-destructive px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                    >
                      {submitting ? "Analyzing…" : "Finish Answer"}
                    </button>
                  )}
                  {phase === "feedback" && nextQ && (
                    <button
                      onClick={startNext}
                      className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      Start Answering Next Question
                    </button>
                  )}
                  {phase === "feedback" && !nextQ && (
                    <button
                      onClick={finishInterview}
                      className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      End Interview
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {feedback && phase === "feedback" && (
            <div className="card-soft p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-success" />
                <h2 className="text-sm font-semibold text-foreground">Coaching for that answer</h2>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Delivery</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-foreground">
                    {feedback.delivery.map((d, i) => (
                      <li key={i}>• {d}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Content</p>
                  <p className="whitespace-pre-wrap">{typeof feedback.content === 'string' ? feedback.content : (feedback.content ? JSON.stringify(feedback.content) : "No content feedback available.")}</p>
                </div>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="card-soft p-6">
              <h1 className="text-xl font-semibold text-foreground">Session report</h1>
              {report ? (
                <>
                  <div className="mt-4 grid gap-3 sm:grid-cols-4">
                    <Stat label="Avg pace" value={`${report.avg_pace_wpm ?? 0} wpm`} />
                    <Stat label="Filler words" value={String(report.total_filler_count ?? 0)} />
                    <Stat label="Avg confidence" value={`${Math.round((report.avg_confidence_score ?? 0) > 1 ? (report.avg_confidence_score ?? 0) : (report.avg_confidence_score ?? 0) * 100)}%`} />
                    <Stat label="Pauses" value={String(report.total_pause_count ?? 0)} />
                  </div>
                  {report.summary_text && (
                    <p className="mt-5 rounded-lg bg-muted/50 p-4 text-sm text-foreground">{report.summary_text}</p>
                  )}
                  <div className="mt-5 space-y-2">
                    {metricsBreakdown.map((m, i) => (
                      <div key={i} className="rounded-lg border border-border p-3 text-sm">
                        <p className="font-medium text-foreground">{m.question_text}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {m.pace_wpm} wpm · {m.filler_count} fillers · {m.pause_count} pauses ·{" "}
                           {Math.round((m.confidence_score ?? 0) > 1 ? (m.confidence_score ?? 0) : (m.confidence_score ?? 0) * 100)}% confidence
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">This session has no remaining questions.</p>
              )}
              <div className="mt-6 flex gap-3">
                <Link to="/dashboard" className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                  Back to dashboard
                </Link>
                <Link to="/history" className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted">
                  View history
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-primary-soft p-4">
      <p className="text-xs text-primary">{label}</p>
      <p className="mt-1 text-lg font-semibold text-foreground">{value}</p>
    </div>
  );
}
