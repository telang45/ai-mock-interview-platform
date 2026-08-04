"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  VideoOff,
  PhoneOff,
  Eye,
  Gauge,
  Clock,
  MessageSquareWarning,
  Smile,
  ThumbsUp,
  AlertTriangle,
  Repeat,
  ArrowRight,
} from "lucide-react";
import { Card, Badge } from "@/components/ui";
import { PulseBar } from "@/components/PulseBar";
import { FacialExpression } from "@/components/FacialExpression";
import { CoachingCard } from "@/components/CoachingCard";
import { useStore } from "@/store/useStore";
import { INTERVIEW_QUESTIONS } from "@/lib/utils";
import { analyzeTranscript, getSpeechRecognition, type SpeechRecognitionLike } from "@/lib/speechAnalytics";
import { fetchCoachingFeedback } from "@/services/interview";
import type { CoachingFeedback } from "@/types";

const FEEDBACK_POOL = [
  { icon: Smile, text: "Good eye contact", tone: "success" as const },
  { icon: AlertTriangle, text: "Speaking a little fast", tone: "warning" as const },
  { icon: ThumbsUp, text: "Clear, structured explanation", tone: "success" as const },
];

function formatTime(s: number) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

export default function InterviewSessionPage() {
  const router = useRouter();
  const config = useStore((s) => s.interviewConfig);
  const liveMetrics = useStore((s) => s.liveMetrics);
  const setLiveMetrics = useStore((s) => s.setLiveMetrics);
  const pushToast = useStore((s) => s.pushToast);

  const [recording, setRecording] = useState(true);
  const [camError, setCamError] = useState(false);
  const [micError, setMicError] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [feedback, setFeedback] = useState<typeof FEEDBACK_POOL>([]);
  const [showCoaching, setShowCoaching] = useState(false);
  const [coachingLoading, setCoachingLoading] = useState(false);
  const [coaching, setCoaching] = useState<CoachingFeedback | null>(null);
  const [repeatedWords, setRepeatedWords] = useState<{ word: string; count: number }[]>([]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wordTimestampsRef = useRef<number[]>([]);
  const startTimeRef = useRef<number>(0);

  // record session start time once, on mount
  useEffect(() => {
    startTimeRef.current = Date.now();
  }, []);

  // elapsed timer
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      setLiveMetrics({ elapsedSeconds: liveMetrics.elapsedSeconds + 1 });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, liveMetrics.elapsedSeconds]);

  // simulate confidence / eye-contact / pace drift (no ML model wired yet)
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      setLiveMetrics({
        confidence: clamp(liveMetrics.confidence + rand(-4, 5)),
        eyeContact: clamp(liveMetrics.eyeContact + rand(-5, 5)),
        pace: clamp(liveMetrics.pace + rand(-4, 4)),
      });
    }, 1800);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, liveMetrics]);

  // Web Speech API — real live transcript, with graceful fallback
  useEffect(() => {
    const recognition = getSpeechRecognition();
    if (!recognition) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time feature-detection on mount
      setSpeechSupported(false);
      return;
    }
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalChunk += result[0].transcript + " ";
          wordTimestampsRef.current.push(Date.now() - startTimeRef.current);
        } else {
          interimChunk += result[0].transcript;
        }
      }
      if (finalChunk) setTranscript((t) => (t + " " + finalChunk).trim());
      setInterimTranscript(interimChunk);
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicError(true);
      }
    };
    recognition.onend = () => {
      if (recording) {
        try {
          recognition.start();
        } catch {
          // already started — ignore
        }
      }
    };

    try {
      if (recording) recognition.start();
    } catch {
      // ignore — recognition may already be running
    }

    return () => {
      recognition.onend = null;
      recognition.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      if (recording) recognition.start();
      else recognition.stop();
    } catch {
      // ignore start/stop races
    }
  }, [recording]);

  // Local analytics — recomputed live from the transcript, no backend call
  useEffect(() => {
    if (!transcript) return;
    const analysis = analyzeTranscript(transcript, liveMetrics.elapsedSeconds || 1, wordTimestampsRef.current);
    setLiveMetrics({ fillerWords: analysis.fillerCount, pace: clamp(analysis.wpm / 2) });
    setRepeatedWords(analysis.repeatedWords);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript]);

  // ambient feedback chips
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      const pick = FEEDBACK_POOL[Math.floor(Math.random() * FEEDBACK_POOL.length)];
      setFeedback((f) => [pick, ...f].slice(0, 4));
    }, 4200);
    return () => clearInterval(id);
  }, [recording]);

  // keyboard shortcut: space to toggle recording
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space" && (e.target as HTMLElement)?.tagName !== "INPUT") {
        e.preventDefault();
        setRecording((r) => !r);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function handleFinishAnswer() {
    setRecording(false);
    setShowCoaching(true);
    setCoachingLoading(true);
    try {
      const result = await fetchCoachingFeedback({
        fillerWords: liveMetrics.fillerWords,
        paceWpm: Math.round(liveMetrics.pace * 2),
        confidence: Math.round(liveMetrics.confidence),
      });
      setCoaching(result);
    } catch {
      pushToast({ title: "Coaching unavailable", description: "Continuing without feedback.", variant: "error" });
    } finally {
      setCoachingLoading(false);
    }
  }

  function handleNextQuestion() {
    setShowCoaching(false);
    setCoaching(null);
    setTranscript("");
    setInterimTranscript("");
    wordTimestampsRef.current = [];
    if (questionIndex + 1 >= INTERVIEW_QUESTIONS.length) {
      handleEnd();
      return;
    }
    setQuestionIndex((i) => i + 1);
    setRecording(true);
  }

  const handleEnd = useCallback(() => {
    pushToast({
      title: "Interview ended",
      description: "Generating your report…",
      variant: "info",
    });
    router.push("/interview/report");
  }, [pushToast, router]);

  const words = (transcript + " " + interimTranscript).trim().split(/\s+/).filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <PulseBar bars={5} seed={6} height={18} />
          <div>
            <p className="text-sm font-medium text-[var(--text)]">
              {config.domain} · {config.type}
            </p>
            <p className="text-xs text-[var(--muted)]">
              {config.difficulty} · {config.personality} interviewer
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone="violet" className="font-mono-data">
            <Clock size={12} /> {formatTime(liveMetrics.elapsedSeconds)}
          </Badge>
          <span className="hidden sm:inline text-xs text-[var(--muted)]">
            Press <kbd className="rounded bg-white/5 px-1.5 py-0.5 font-mono-data">Space</kbd> to{" "}
            {recording ? "pause" : "resume"}
          </span>
        </div>
      </div>

      {!speechSupported && (
        <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-300">
          Live speech-to-text isn&apos;t supported in this browser. Try Chrome or Edge for live transcription — the interview still works without it.
        </div>
      )}
      {micError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          Microphone access was denied. Allow microphone permissions to enable live transcript & speech analytics.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* camera */}
            <Card className="relative p-0 overflow-hidden aspect-[4/3]" glow>
              {!camError ? (
                <Webcam
                  audio={false}
                  mirrored
                  onUserMediaError={() => setCamError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-[var(--surface-2)] text-[var(--muted)]">
                  <VideoOff size={26} />
                  <p className="text-xs">Camera unavailable — allow access to enable tracking</p>
                </div>
              )}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  {recording && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      recording ? "bg-rose-500" : "bg-[var(--muted)]"
                    }`}
                  />
                </span>
                <span className="text-[10px] font-mono-data text-white bg-black/40 rounded px-1.5 py-0.5">
                  {recording ? "REC" : "PAUSED"}
                </span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <Badge tone="neutral" className="bg-black/40 backdrop-blur-sm border-white/10">
                  <Eye size={11} /> Eye contact {Math.round(liveMetrics.eyeContact)}%
                </Badge>
                <FacialExpression active={recording && !camError} />
              </div>
            </Card>

            {/* AI interviewer */}
            <Card className="flex flex-col justify-between" glow>
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="h-11 w-11 rounded-full bg-gradient-to-br from-[var(--violet)] to-[var(--cyan)] flex items-center justify-center text-white font-display font-semibold">
                    AI
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[var(--text)]">AI Interviewer</p>
                    <p className="text-xs text-[var(--muted)]">{config.personality} mode</p>
                  </div>
                </div>
                <p className="text-xs text-[var(--muted)] mb-2">
                  Question {questionIndex + 1} of {INTERVIEW_QUESTIONS.length}
                </p>
                <p className="font-display text-lg md:text-xl font-semibold leading-snug">
                  {INTERVIEW_QUESTIONS[questionIndex]}
                </p>
              </div>
              <PulseBar bars={20} seed={15} height={36} live={recording} />
            </Card>
          </div>

          {/* live transcript */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium">Live transcript</p>
              <Badge tone={recording ? "success" : "neutral"}>
                {recording ? "Listening…" : "Paused"}
              </Badge>
            </div>
            <div className="min-h-[90px] max-h-[160px] overflow-y-auto font-mono-data text-sm leading-relaxed text-[var(--text)]">
              {words.length === 0 && (
                <span className="text-[var(--muted)]">
                  {speechSupported
                    ? "Your answer will appear here as you speak…"
                    : "Live transcription unavailable in this browser."}
                </span>
              )}
              {words.map((w, i) => (
                <span key={i} className="mr-1 inline-block">
                  {w}
                </span>
              ))}
              {recording && (
                <span className="inline-block w-1.5 h-4 bg-[var(--violet)] ml-0.5 animate-pulse align-middle" />
              )}
            </div>
            {repeatedWords.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {repeatedWords.map((r) => (
                  <Badge key={r.word} tone="warning">
                    <Repeat size={10} /> &ldquo;{r.word}&rdquo; ×{r.count}
                  </Badge>
                ))}
              </div>
            )}
          </Card>

          {/* feedback chips */}
          <div className="flex flex-wrap gap-2 min-h-[36px]">
            <AnimatePresence>
              {feedback.map((f, i) => (
                <motion.div
                  key={`${f.text}-${i}-${feedback.length}`}
                  initial={{ opacity: 0, scale: 0.8, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                >
                  <Badge tone={f.tone}>
                    <f.icon size={12} /> {f.text}
                  </Badge>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {showCoaching && (
            <CoachingCard feedback={coaching} loading={coachingLoading} onNext={handleNextQuestion} />
          )}

          {/* controls */}
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => setRecording((r) => !r)}
              className="h-12 w-12 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--text)] hover:border-[var(--violet)]/60 transition-colors"
              aria-label={recording ? "Pause microphone" : "Resume microphone"}
            >
              {recording ? <Mic size={18} /> : <MicOff size={18} />}
            </button>
            {!showCoaching && (
              <button
                onClick={handleFinishAnswer}
                className="h-12 px-6 rounded-full bg-[var(--violet)] hover:bg-[var(--violet-hi)] text-white flex items-center gap-2 text-sm font-medium transition-colors"
              >
                Finish Answer <ArrowRight size={16} />
              </button>
            )}
            <button
              onClick={handleEnd}
              className="h-12 px-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center gap-2 text-sm font-medium transition-colors"
            >
              <PhoneOff size={16} /> End Interview
            </button>
          </div>
        </div>

        {/* sidebar metrics */}
        <div className="flex flex-col gap-4">
          <MetricBar icon={Gauge} label="Confidence" value={liveMetrics.confidence} color="var(--violet)" />
          <MetricBar icon={Eye} label="Eye Contact" value={liveMetrics.eyeContact} color="var(--cyan)" />
          <MetricBar icon={Gauge} label="Pace" value={liveMetrics.pace} color="var(--amber)" />
          <Card className="!p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <MessageSquareWarning size={14} /> Filler words
              </span>
              <span className="font-mono-data text-sm text-[var(--text)]">
                {liveMetrics.fillerWords}
              </span>
            </div>
          </Card>
          <Card className="!p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <Clock size={14} /> Time elapsed
              </span>
              <span className="font-mono-data text-sm text-[var(--text)]">
                {formatTime(liveMetrics.elapsedSeconds)}
              </span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetricBar({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Gauge;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <Card className="!p-4">
      <div className="flex items-center justify-between mb-2.5">
        <span className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <Icon size={14} /> {label}
        </span>
        <span className="font-mono-data text-sm text-[var(--text)]">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </Card>
  );
}

function clamp(v: number) {
  return Math.max(10, Math.min(99, v));
}
function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
