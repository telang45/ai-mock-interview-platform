import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Deterministic pseudo-random generator so SSR/CSR mock data never mismatches */
export function seededWave(len: number, seed = 1, amp = 1) {
  const out: number[] = [];
  let s = seed;
  for (let i = 0; i < len; i++) {
    s = (s * 9301 + 49297) % 233280;
    const rnd = s / 233280;
    out.push(Math.max(0.08, Math.min(1, amp * (0.35 + rnd * 0.65))));
  }
  return out;
}

export const MOCK_HISTORY = [
  { session: "Mon", confidence: 62, pace: 58, fillers: 9 },
  { session: "Tue", confidence: 68, pace: 64, fillers: 7 },
  { session: "Wed", confidence: 71, pace: 70, fillers: 6 },
  { session: "Thu", confidence: 75, pace: 73, fillers: 5 },
  { session: "Fri", confidence: 79, pace: 77, fillers: 4 },
  { session: "Sat", confidence: 83, pace: 80, fillers: 3 },
  { session: "Sun", confidence: 88, pace: 85, fillers: 2 },
];

export const MOCK_RADAR = [
  { skill: "Technical", value: 82 },
  { skill: "Communication", value: 76 },
  { skill: "Confidence", value: 88 },
  { skill: "Body Language", value: 71 },
  { skill: "Clarity", value: 79 },
  { skill: "Structure", value: 74 },
];

export const MOCK_FILLERS = [
  { word: "um", count: 12 },
  { word: "like", count: 9 },
  { word: "actually", count: 6 },
  { word: "basically", count: 4 },
  { word: "you know", count: 3 },
];

export const INTERVIEW_QUESTIONS = [
  "Tell me about yourself and your journey into software engineering.",
  "Walk me through a challenging project you shipped recently.",
  "How do you approach debugging a production issue under pressure?",
  "Explain a time you disagreed with a teammate — how did you resolve it?",
  "What's a system design decision you'd make differently in hindsight?",
];
