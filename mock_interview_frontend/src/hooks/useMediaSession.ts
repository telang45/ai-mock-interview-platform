import { useCallback, useEffect, useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */

export function useSpeechRecognition() {
  const recognitionRef = useRef<any>(null);

  // ── Accumulated transcript ref (source of truth across recognition restarts) ──
  const transcriptRef = useRef("");
  const interimRef = useRef("");

  // ── React state that mirrors the refs for UI rendering ──
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Active-answering gate: only true while the user is recording an answer ──
  const isAnsweringRef = useRef(false);

  // ── Secure-context pre-check ──
  useEffect(() => {
    // Web Speech API requires a secure context (HTTPS or localhost).
    // Detect insecure origins early and surface a clear message.
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "[::1]";
    const isSecure = window.isSecureContext ?? window.location.protocol === "https:";

    if (!isSecure && !isLocalhost) {
      setSupported(false);
      setError(
        "Speech recognition requires HTTPS or localhost. " +
        "Please access this page over a secure connection."
      );
      return;
    }

    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }

    const rec: any = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    // ── onresult: accumulate into transcriptRef, then sync to React state ──
    rec.onresult = (event: any) => {
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text: string = res[0]?.transcript ?? "";
        if (res.isFinal) {
          transcriptRef.current += text + " ";
        } else {
          interimText += text;
        }
      }
      interimRef.current = interimText;

      // Sync refs → React state so the UI re-renders
      setTranscript(transcriptRef.current);
      setInterim(interimText);
    };

    // ── onerror: map every SpeechRecognition error code to a friendly message ──
    rec.onerror = (e: any) => {
      const code: string = e?.error ?? "unknown";

      switch (code) {
        // Transient / ignorable — the recognizer will restart via onend
        case "no-speech":
        case "aborted":
          return;

        // Hard permission errors — stop retrying
        case "not-allowed":
        case "service-not-allowed":
          isAnsweringRef.current = false;
          setError(
            "Microphone permission denied. Allow microphone access in your browser settings to enable live transcription."
          );
          setListening(false);
          return;

        // No microphone hardware
        case "audio-capture":
          isAnsweringRef.current = false;
          setError(
            "No microphone was found. Please connect a microphone and try again."
          );
          setListening(false);
          return;

        // Network-dependent speech service unreachable
        case "network":
          setError(
            "Speech recognition network error. Check your internet connection and try again."
          );
          // Don't kill isAnsweringRef — the onend handler will attempt a restart
          return;

        // Language not supported
        case "language-not-supported":
          isAnsweringRef.current = false;
          setError("The selected language is not supported by this browser's speech recognition.");
          setListening(false);
          return;

        default:
          setError(`Speech recognition error: ${code}`);
          return;
      }
    };

    // ── onend: conditionally restart only while the user is actively answering ──
    rec.onend = () => {
      if (isAnsweringRef.current) {
        // Chrome can throw InvalidStateError when start() is called while the
        // recognizer is still in the "stopping" micro-state. Wrap in try/catch
        // and schedule a single retry.
        try {
          rec.start();
        } catch {
          setTimeout(() => {
            if (isAnsweringRef.current) {
              try {
                rec.start();
              } catch {
                /* give up this cycle; next onend will retry if needed */
              }
            }
          }, 200);
        }
      } else {
        setListening(false);
      }
    };

    recognitionRef.current = rec;

    // ── Cleanup on unmount ──
    return () => {
      isAnsweringRef.current = false;
      try {
        rec.stop();
      } catch {
        /* noop */
      }
    };
  }, []);

  // ── start(): reset all state, open the gate, kick off recognition ──
  const start = useCallback(() => {
    // Clear accumulated transcript for the new question
    transcriptRef.current = "";
    interimRef.current = "";
    setTranscript("");
    setInterim("");
    setError(null);

    isAnsweringRef.current = true;

    try {
      recognitionRef.current?.start();
      setListening(true);
    } catch {
      /* already started — harmless */
    }
  }, []);

  // ── stop(): close the gate, stop recognition, return accumulated text ──
  const stop = useCallback(() => {
    isAnsweringRef.current = false;

    try {
      recognitionRef.current?.stop();
    } catch {
      /* noop */
    }

    setListening(false);
    setInterim("");

    // Prefer the fully accumulated finalised text; fall back to the latest
    // interim so a short utterance still being finalised isn't lost.
    const text = transcriptRef.current.trim() || interimRef.current.trim();

    // Reset refs so the next question starts clean
    transcriptRef.current = "";
    interimRef.current = "";

    return text;
  }, []);

  return { transcript, interim, listening, supported, error, start, stop };
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setError(null);
    try {
      // Request video only. The Web Speech API captures audio separately;
      // requesting audio here would monopolise the mic and silence recognition.
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setActive(true);
    } catch {
      setError("Camera and microphone access is required to answer. Please allow permissions.");
      setActive(false);
    }
  }, []);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setActive(false);
  }, []);

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  return { videoRef, active, error, start, stop };
}
