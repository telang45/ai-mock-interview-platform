export type Theme = "dark" | "light";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "error" | "info";
}

export interface InterviewConfig {
  domain: string;
  difficulty: "Easy" | "Medium" | "Hard";
  type: "Technical" | "HR" | "Behavioral" | "System Design";
  language: string;
  personality: "Friendly" | "Neutral" | "Strict";
}

export interface LiveMetrics {
  confidence: number;
  eyeContact: number;
  pace: number;
  fillerWords: number;
  elapsedSeconds: number;
}

/* ---------------------------------------------------------------------- */
/* Auth                                                                    */
/* ---------------------------------------------------------------------- */

export interface AuthUser {
  user_id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

/* ---------------------------------------------------------------------- */
/* Dashboard                                                                */
/* ---------------------------------------------------------------------- */

export interface DashboardFilters {
  domain?: string;
  from?: string;
  to?: string;
}

export interface DashboardSummary {
  overallScore: number;
  streakDays: number;
  confidenceTrend: { session: string; confidence: number }[];
  fillerWordsTrend: { session: string; fillers: number }[];
  paceTrend: { session: string; wpm: number }[];
}

/* ---------------------------------------------------------------------- */
/* History / Comparison                                                    */
/* ---------------------------------------------------------------------- */

export interface InterviewSession {
  id: string;
  role: string;
  domain: string;
  type: string;
  date: string;
  score: number;
  confidence: number;
  fillerWords: number;
  paceWpm: number;
  durationSeconds: number;
}

/* ---------------------------------------------------------------------- */
/* Interview session / coaching / custom questions                        */
/* ---------------------------------------------------------------------- */

export type InterviewMode = "own" | "bank" | "adaptive";

export interface CustomQuestion {
  id: string;
  text: string;
  source: "typed" | "uploaded";
}

export interface CoachingFeedback {
  strengths: string[];
  improvements: string[];
  deliveryScore: number;
  confidence: number;
  fillerWords: number;
  paceWpm: number;
  nextAction: string;
}
