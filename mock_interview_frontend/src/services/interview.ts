import { apiFetch, mockDelay, USE_MOCKS } from "./config";
import type { CoachingFeedback, CustomQuestion, InterviewConfig } from "@/types";

export interface CreateSessionPayload {
  config: InterviewConfig;
  mode: "own" | "bank" | "adaptive";
  questions?: CustomQuestion[];
}

export interface CreateSessionResponse {
  session_id: string;
  questions: string[];
}

/**
 * POST /sessions
 * Backend endpoint not available yet. Returns a mock session id + a
 * question set (either the user's own questions or the system bank).
 */
export async function createSession(
  payload: CreateSessionPayload
): Promise<CreateSessionResponse> {
  if (USE_MOCKS) {
    await mockDelay(500);
    const bankQuestions = [
      "Tell me about yourself and your journey into this field.",
      "Walk me through a challenging project you shipped recently.",
      "How do you approach a problem when requirements are unclear?",
      "Describe a time you disagreed with a teammate — how did you resolve it?",
      "What's a decision you'd make differently in hindsight?",
    ];
    const questions =
      payload.mode === "own" && payload.questions?.length
        ? payload.questions.map((q) => q.text)
        : bankQuestions;
    return { session_id: `mock_session_${Date.now()}`, questions };
  }
  return apiFetch<CreateSessionResponse>("/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * Coaching feedback shown after an answer.
 * Real LLM coaching is deferred — this returns mock analysis built from
 * whatever local speech-analytics numbers are passed in, so the card feels
 * grounded rather than random once the UI is wired to real transcripts.
 */
export async function fetchCoachingFeedback(input: {
  fillerWords: number;
  paceWpm: number;
  confidence: number;
}): Promise<CoachingFeedback> {
  if (USE_MOCKS) {
    await mockDelay(900);
    return {
      strengths: [
        "Clear structure with a beginning, middle, and end",
        "Good use of a concrete example to back up the claim",
      ],
      improvements:
        input.fillerWords > 5
          ? ["Try pausing silently instead of using filler words like \"um\" or \"like\""]
          : ["Slow down slightly on technical terms so they land clearly"],
      deliveryScore: Math.round((input.confidence + (100 - Math.min(input.fillerWords * 5, 100))) / 2),
      confidence: input.confidence,
      fillerWords: input.fillerWords,
      paceWpm: input.paceWpm,
      nextAction: "Practice one more answer focusing on pacing before your next session.",
    };
  }
  return apiFetch<CoachingFeedback>("/interview/coaching", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
