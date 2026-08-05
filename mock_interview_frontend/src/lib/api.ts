/**
 * Real API client — talks to the FastAPI backend at http://127.0.0.1:8000.
 * Replaces the old mock-api.ts localStorage layer.
 */

export type Mode = "user_provided" | "scripted_bank" | "live_adaptive";

const API_BASE = "http://127.0.0.1:8000";
const USER_KEY = "user_id";

// ─── Auth helpers ──────────────────────────────────────────────

export function getUserId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(USER_KEY);
}

export function logout() {
  window.localStorage.removeItem(USER_KEY);
}

// ─── Fetch wrapper ─────────────────────────────────────────────

async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const userId = getUserId();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (userId) headers["X-User-ID"] = userId;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail ?? JSON.stringify(body);
    } catch { /* ignore */ }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

// ─── Domain list (static, matches backend question bank) ───────

export const DOMAINS = [
  "Software Engineering",
  "Data Science",
  "Product Management",
  "Marketing",
  "Finance",
  "General / Behavioral",
];

// ─── Auth ──────────────────────────────────────────────────────

export async function register(email: string, password: string, name: string) {
  const data = await apiFetch<{ user_id: number; email: string; name: string | null }>(
    "/auth/register",
    { method: "POST", body: JSON.stringify({ email, password, name }) },
  );
  window.localStorage.setItem(USER_KEY, String(data.user_id));
  return data;
}

export async function login(email: string, password: string) {
  const data = await apiFetch<{ user_id: number }>(
    "/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
  window.localStorage.setItem(USER_KEY, String(data.user_id));
  return data;
}

// ─── Sessions ──────────────────────────────────────────────────

export interface SessionCreateInput {
  mode: Mode;
  domain: string;
  questions?: string[] | undefined;
  question_count?: number | undefined;
}

export interface QuestionDetail {
  question_id: number | null;
  text: string | null;
  order?: number | null | undefined;
}

export interface SessionCreateResponse {
  session_id: number;
  mode: string;
  domain: string | null;
  status: string;
  question_bank?: QuestionDetail[] | null | undefined;
  first_question?: QuestionDetail | null | undefined;
}

export async function createSession(input: SessionCreateInput): Promise<SessionCreateResponse> {
  // Map frontend mode name to backend mode name
  const mode = input.mode === "user_provided" ? "scripted_own" : input.mode;
  return apiFetch<SessionCreateResponse>("/sessions", {
    method: "POST",
    body: JSON.stringify({
      mode,
      domain: input.domain,
      questions: input.mode === "user_provided" ? input.questions : undefined,
      question_count: input.mode === "scripted_bank" ? input.question_count : undefined,
    }),
  });
}

// ─── Next question ─────────────────────────────────────────────

export interface NextQuestionResponse {
  question_id: number | null;
  text?: string | null | undefined;
  question_order?: number | null | undefined;
  message?: string | null | undefined;
}

export async function getNextQuestion(sessionId: number | string): Promise<NextQuestionResponse> {
  return apiFetch<NextQuestionResponse>(`/sessions/${sessionId}/next-question`);
}

// ─── Submit answer ─────────────────────────────────────────────

export interface AnswerPayload {
  question_id: number | string;
  filler_words: Record<string, number>;
  pace_wpm: number;
  pause_count: number;
  repeated_words: Record<string, number>;
  inappropriate_words: string[];
  confidence_score: number;
  word_count: number;
  duration_seconds: number;
  answer_transcript?: string | undefined;
}

export interface ContentFeedback {
  what_to_say_more: string;
  what_to_avoid: string;
  structural_tip: string;
}

export interface AnswerSubmitResponse {
  analysis_id: number;
  delivery_feedback: string[];
  content_feedback: ContentFeedback | null;
  next_question: { question_id: number | null; text: string | null; question_order?: number | null | undefined } | null;
}

export async function submitAnswer(
  sessionId: number | string,
  payload: AnswerPayload,
): Promise<AnswerSubmitResponse> {
  return apiFetch<AnswerSubmitResponse>(`/sessions/${sessionId}/answers`, {
    method: "POST",
    body: JSON.stringify({
      question_id: Number(payload.question_id),
      filler_words: payload.filler_words,
      pace_wpm: payload.pace_wpm,
      pause_count: payload.pause_count,
      long_pause_seconds: 0.0, // frontend doesn't measure this
      repeated_words: payload.repeated_words,
      inappropriate_words: payload.inappropriate_words,
      facial_expression: {},  // frontend doesn't capture this
      answer_transcript: payload.answer_transcript ?? undefined,
    }),
  });
}

// ─── End session ───────────────────────────────────────────────

export interface SessionReport {
  id?: number | undefined;
  session_id?: number | undefined;
  avg_pace_wpm: number;
  total_filler_count: number;
  avg_confidence_score: number;
  total_pause_count: number;
  metrics_breakdown: Record<string, unknown> | MetricBreakdownItem[];
  summary_text: string;
  generated_at: string;
}

export interface MetricBreakdownItem {
  question_text: string;
  pace_wpm: number;
  filler_count: number;
  pause_count: number;
  confidence_score: number;
}

export interface SessionEndResponse {
  session_id: number;
  status: string;
  report: SessionReport | null;
}

export async function endSession(sessionId: number | string): Promise<SessionEndResponse> {
  return apiFetch<SessionEndResponse>(`/sessions/${sessionId}/end`, { method: "POST" });
}

// ─── Dashboard ─────────────────────────────────────────────────

export interface DashboardData {
  confidence_trend: { session_id: number; date: string; avg_confidence: number | null }[];
  filler_trend: { session_id: number; date: string; total_fillers: number | null }[];
  pace_trend: { session_id: number; date: string; avg_pace: number | null }[];
}

export async function getDashboard(filters?: {
  domain?: string | undefined;
  start_date?: string | undefined;
  end_date?: string | undefined;
} | undefined): Promise<DashboardData> {
  const params = new URLSearchParams();
  if (filters?.domain && filters.domain !== "all") params.set("domain", filters.domain);
  if (filters?.start_date) params.set("start_date", filters.start_date);
  if (filters?.end_date) params.set("end_date", filters.end_date);
  const qs = params.toString();
  return apiFetch<DashboardData>(`/dashboard${qs ? `?${qs}` : ""}`);
}

// ─── History ───────────────────────────────────────────────────

export interface HistorySession {
  session_id: number;
  mode: string;
  domain: string | null;
  started_at: string;
  ended_at: string | null;
  status: string;
}

export interface HistoryListResponse {
  sessions: HistorySession[];
}

export async function getHistory(filters?: {
  domain?: string | undefined;
  start_date?: string | undefined;
  end_date?: string | undefined;
} | undefined): Promise<HistoryListResponse> {
  const params = new URLSearchParams();
  if (filters?.domain && filters.domain !== "all") params.set("domain", filters.domain);
  if (filters?.start_date) params.set("start_date", filters.start_date);
  if (filters?.end_date) params.set("end_date", filters.end_date);
  const qs = params.toString();
  return apiFetch<HistoryListResponse>(`/history${qs ? `?${qs}` : ""}`);
}

export interface AnswerAnalysisDetail {
  id: number;
  session_question_id: number;
  filler_words: Record<string, number> | null;
  pace_wpm: number | null;
  pause_count: number | null;
  long_pause_seconds: number | null;
  repeated_words: Record<string, number> | null;
  inappropriate_words: string[] | null;
  facial_expression: Record<string, unknown> | null;
  delivery_feedback: string[] | null;
  content_feedback: ContentFeedback | Record<string, string> | null;
  answered_at: string;
}

export interface SessionQuestionDetail {
  id: number;
  question_order: number;
  question_text: string;
  source: string;
  analysis: AnswerAnalysisDetail | null;
}

export interface SessionReportDetail {
  id: number;
  session_id: number;
  avg_pace_wpm: number | null;
  total_filler_count: number | null;
  avg_confidence_score: number | null;
  total_pause_count: number | null;
  metrics_breakdown: Record<string, unknown> | null;
  summary_text: string | null;
  generated_at: string;
}

export interface HistorySessionDetail {
  session_id: number;
  mode: string;
  domain: string | null;
  status: string;
  started_at: string;
  ended_at: string | null;
  questions: SessionQuestionDetail[];
  report: SessionReportDetail | null;
}

export async function getSessionDetail(
  sessionId: number | string,
): Promise<HistorySessionDetail> {
  return apiFetch<HistorySessionDetail>(`/history/${sessionId}`);
}

// ─── Comparison ────────────────────────────────────────────────

export interface EligibilityResponse {
  eligible: boolean;
  completed_session_count: number;
}

export async function checkComparisonEligibility(): Promise<EligibilityResponse> {
  return apiFetch<EligibilityResponse>("/comparison/eligible");
}

export interface ComparisonMetrics {
  avg_pace_wpm: number | null;
  total_filler_count: number | null;
  avg_confidence_score: number | null;
  total_pause_count: number | null;
  metrics_breakdown: Record<string, unknown> | null;
  summary_text: string | null;
}

export interface ComparisonResult {
  comparison_id: number;
  session_a_metrics: ComparisonMetrics;
  session_b_metrics: ComparisonMetrics;
  llm_insight: string;
}

export async function compareSessions(
  idA: number | string,
  idB: number | string,
): Promise<ComparisonResult> {
  return apiFetch<ComparisonResult>("/comparison", {
    method: "POST",
    body: JSON.stringify({ session_id_a: Number(idA), session_id_b: Number(idB) }),
  });
}
