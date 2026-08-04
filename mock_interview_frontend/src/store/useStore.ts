"use client";

import { create } from "zustand";
import type {
  AuthUser,
  CustomQuestion,
  InterviewConfig,
  InterviewMode,
  LiveMetrics,
  Theme,
  ToastItem,
} from "@/types";

interface AppState {
  theme: Theme;
  toggleTheme: () => void;

  toasts: ToastItem[];
  pushToast: (t: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;

  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;

  interviewConfig: InterviewConfig;
  setInterviewConfig: (c: Partial<InterviewConfig>) => void;

  liveMetrics: LiveMetrics;
  setLiveMetrics: (m: Partial<LiveMetrics>) => void;

  authUser: AuthUser | null;
  setAuthUser: (u: AuthUser | null) => void;

  interviewMode: InterviewMode;
  setInterviewMode: (m: InterviewMode) => void;

  customQuestions: CustomQuestion[];
  setCustomQuestions: (q: CustomQuestion[]) => void;
  addCustomQuestion: (q: CustomQuestion) => void;
  removeCustomQuestion: (id: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  theme: "dark",
  toggleTheme: () => set({ theme: get().theme === "dark" ? "light" : "dark" }),

  toasts: [],
  pushToast: (t) =>
    set((s) => ({ toasts: [...s.toasts, { ...t, id: crypto.randomUUID() }] })),
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  commandOpen: false,
  setCommandOpen: (v) => set({ commandOpen: v }),

  interviewConfig: {
    domain: "Software Engineering",
    difficulty: "Medium",
    type: "Technical",
    language: "English",
    personality: "Friendly",
  },
  setInterviewConfig: (c) =>
    set((s) => ({ interviewConfig: { ...s.interviewConfig, ...c } })),

  liveMetrics: {
    confidence: 72,
    eyeContact: 65,
    pace: 68,
    fillerWords: 3,
    elapsedSeconds: 0,
  },
  setLiveMetrics: (m) =>
    set((s) => ({ liveMetrics: { ...s.liveMetrics, ...m } })),

  authUser: null,
  setAuthUser: (u) => set({ authUser: u }),

  interviewMode: "bank",
  setInterviewMode: (m) => set({ interviewMode: m }),

  customQuestions: [],
  setCustomQuestions: (q) => set({ customQuestions: q }),
  addCustomQuestion: (q) =>
    set((s) => ({ customQuestions: [...s.customQuestions, q] })),
  removeCustomQuestion: (id) =>
    set((s) => ({ customQuestions: s.customQuestions.filter((q) => q.id !== id) })),
}));
