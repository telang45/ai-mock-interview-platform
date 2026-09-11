export const FILLER_WORDS = ["um", "uh", "like", "basically", "you know"];
export const INAPPROPRIATE_WORDS = [
  "damn",
  "hell",
  "crap",
  "stupid",
  "sucks",
  "shut up",
  "idiot",
  "hate",
];

const STOP_WORDS = new Set([
  "the","a","an","and","or","but","if","so","to","of","in","on","for","with","at","by","from",
  "is","are","was","were","be","been","am","it","its","this","that","these","those","i","you",
  "we","they","he","she","my","our","your","their","as","not","do","did","does","have","has",
  "had","will","would","can","could","about","then","than","there","just","also","me","them",
]);

export interface LocalAnalysis {
  filler_words: Record<string, number>;
  pace_wpm: number;
  pause_count: number;
  repeated_words: Record<string, number>;
  inappropriate_words: string[];
  confidence_score: number;
  word_count: number;
  duration_seconds: number;
}

export function analyzeTranscript(transcript: string, durationSeconds: number): LocalAnalysis {
  const text = transcript.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const word_count = words.length;

  const filler_words: Record<string, number> = {};
  for (const f of FILLER_WORDS) {
    const matches = text.match(new RegExp(`\\b${f.replace(" ", "\\s+")}\\b`, "g"));
    if (matches && matches.length) filler_words[f] = matches.length;
  }

  const minutes = Math.max(durationSeconds, 1) / 60;
  const pace_wpm = Math.round(word_count / minutes) || 0;

  const pause_count = Math.floor(Math.random() * 3); // simulated, <= 2

  const repeated_words: Record<string, number> = {};
  let currentWord = "";
  let currentStreak = 0;
  for (const raw of words) {
    const w = raw.replace(/[^a-z']/g, "");
    if (!w) continue;
    if (w === currentWord) {
      currentStreak++;
      if (currentStreak > 2) {
        repeated_words[w] = Math.max(repeated_words[w] ?? 0, currentStreak);
      }
    } else {
      currentWord = w;
      currentStreak = 1;
    }
  }

  const inappropriate_words = INAPPROPRIATE_WORDS.filter((w) =>
    new RegExp(`\\b${w.replace(" ", "\\s+")}\\b`).test(text),
  );

  const confidence_score = Number((0.4 + Math.random() * 0.5).toFixed(2));

  return {
    filler_words,
    pace_wpm,
    pause_count,
    repeated_words,
    inappropriate_words,
    confidence_score,
    word_count,
    duration_seconds: Math.round(durationSeconds),
  };
}
