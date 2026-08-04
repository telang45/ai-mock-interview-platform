import { apiFetch, mockDelay, USE_MOCKS } from "./config";
import type { InterviewSession } from "@/types";

const MOCK_SESSIONS: InterviewSession[] = [
  { id: "s1", role: "Frontend Engineer", domain: "Software Engineering", type: "Technical", date: "2026-07-26", score: 88, confidence: 84, fillerWords: 3, paceWpm: 138, durationSeconds: 920 },
  { id: "s2", role: "Full-Stack Developer", domain: "Software Engineering", type: "System Design", date: "2026-07-22", score: 74, confidence: 71, fillerWords: 7, paceWpm: 121, durationSeconds: 860 },
  { id: "s3", role: "React Developer", domain: "Software Engineering", type: "Behavioral", date: "2026-07-17", score: 81, confidence: 79, fillerWords: 5, paceWpm: 129, durationSeconds: 780 },
  { id: "s4", role: "Product Engineer", domain: "Product Management", type: "HR", date: "2026-07-12", score: 69, confidence: 65, fillerWords: 9, paceWpm: 112, durationSeconds: 700 },
  { id: "s5", role: "Frontend Engineer", domain: "Software Engineering", type: "Technical", date: "2026-07-06", score: 63, confidence: 60, fillerWords: 11, paceWpm: 104, durationSeconds: 640 },
  { id: "s6", role: "Data Analyst", domain: "Data Science", type: "Technical", date: "2026-07-01", score: 77, confidence: 73, fillerWords: 6, paceWpm: 118, durationSeconds: 710 },
];

/** GET /history — falls back to mock sessions until the backend endpoint ships. */
export async function fetchHistory(): Promise<InterviewSession[]> {
  if (USE_MOCKS) {
    await mockDelay(600);
    return MOCK_SESSIONS;
  }
  return apiFetch<InterviewSession[]>("/history");
}

/** POST /comparison — compares two sessions by id. Mock returns the two local records. */
export async function compareSessions(
  idA: string,
  idB: string
): Promise<{ a: InterviewSession; b: InterviewSession }> {
  if (USE_MOCKS) {
    await mockDelay(500);
    const a = MOCK_SESSIONS.find((s) => s.id === idA) ?? MOCK_SESSIONS[0];
    const b = MOCK_SESSIONS.find((s) => s.id === idB) ?? MOCK_SESSIONS[1];
    return { a, b };
  }
  return apiFetch(`/comparison?a=${idA}&b=${idB}`, { method: "POST" });
}
