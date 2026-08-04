/**
 * Local speech analytics — runs entirely in the browser on the live transcript.
 * No backend dependency. Designed to be fed incrementally as words arrive
 * from the Web Speech API.
 */

export const FILLER_WORDS = [
  "um", "uh", "erm", "like", "you know", "basically", "actually",
  "literally", "sort of", "kind of", "i mean", "so yeah", "right",
];

/** Small, configurable list — intentionally short and non-explicit for demo purposes. */
export const INAPPROPRIATE_WORDS = ["damn", "crap", "stupid", "idiot", "hate"];

export interface TranscriptAnalysis {
  wordCount: number;
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
  wpm: number;
  repeatedWords: { word: string; count: number }[];
  flaggedWords: string[];
  longestPauseMs: number;
}

/**
 * Analyze a transcript given elapsed recording time.
 * `wordTimestamps` (ms since start) is optional — when provided, enables
 * real pause detection; otherwise pause detection is skipped gracefully.
 */
export function analyzeTranscript(
  transcript: string,
  elapsedSeconds: number,
  wordTimestamps?: number[]
): TranscriptAnalysis {
  const normalized = transcript.toLowerCase().trim();
  const words = normalized.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Filler word detection (supports multi-word fillers like "you know")
  const fillerBreakdown: Record<string, number> = {};
  let fillerCount = 0;
  for (const filler of FILLER_WORDS) {
    const re = new RegExp(`\\b${filler.replace(/ /g, "\\s+")}\\b`, "g");
    const matches = normalized.match(re);
    if (matches?.length) {
      fillerBreakdown[filler] = matches.length;
      fillerCount += matches.length;
    }
  }

  // WPM
  const minutes = Math.max(elapsedSeconds / 60, 1 / 60);
  const wpm = Math.round(wordCount / minutes);

  // Repeated word detection (consecutive or high-frequency non-trivial words)
  const stopwords = new Set(["the", "a", "an", "is", "to", "of", "and", "in", "i", "it", "that"]);
  const freq: Record<string, number> = {};
  for (const w of words) {
    const clean = w.replace(/[^a-z']/g, "");
    if (!clean || stopwords.has(clean) || clean.length < 3) continue;
    freq[clean] = (freq[clean] || 0) + 1;
  }
  const repeatedWords = Object.entries(freq)
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));

  // Inappropriate word flagging
  const flaggedWords = words
    .map((w) => w.replace(/[^a-z']/g, ""))
    .filter((w) => INAPPROPRIATE_WORDS.includes(w));

  // Basic pause detection from timestamps (gap between consecutive words)
  let longestPauseMs = 0;
  if (wordTimestamps && wordTimestamps.length > 1) {
    for (let i = 1; i < wordTimestamps.length; i++) {
      const gap = wordTimestamps[i] - wordTimestamps[i - 1];
      if (gap > longestPauseMs) longestPauseMs = gap;
    }
  }

  return {
    wordCount,
    fillerCount,
    fillerBreakdown,
    wpm,
    repeatedWords,
    flaggedWords: Array.from(new Set(flaggedWords)),
    longestPauseMs,
  };
}

/** Minimal typing for the non-standard Web Speech API, scoped to what we use. */
export interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: { 0: { transcript: string }; isFinal: boolean };
  };
}

/** Returns a browser SpeechRecognition instance, or null if unsupported. */
export function getSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";
  return recognition;
}
