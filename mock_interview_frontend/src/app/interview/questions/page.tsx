"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Trash2, Pencil, Plus, ArrowRight, Check } from "lucide-react";
import { Button, Card, Badge } from "@/components/ui";
import { EmptyState } from "@/components/StateViews";
import { useStore } from "@/store/useStore";
import type { CustomQuestion } from "@/types";

/**
 * UI-only "My Own Questions" flow. No backend dependency: questions are
 * held in the Zustand store and handed to services/interview.ts's
 * createSession() mock when the user starts the interview.
 */
export default function MyOwnQuestionsPage() {
  const router = useRouter();
  const questions = useStore((s) => s.customQuestions);
  const addQuestion = useStore((s) => s.addCustomQuestion);
  const removeQuestion = useStore((s) => s.removeCustomQuestion);
  const setQuestions = useStore((s) => s.setCustomQuestions);

  const [draft, setDraft] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  function addFromTextarea() {
    const lines = draft
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    lines.forEach((text) =>
      addQuestion({ id: crypto.randomUUID(), text, source: "typed" })
    );
    setDraft("");
  }

  function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || "");
        text
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((line) =>
            addQuestion({ id: crypto.randomUUID(), text: line, source: "uploaded" })
          );
      };
      reader.readAsText(file);
    });
  }

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      handleFiles(e.dataTransfer.files);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  function startEdit(q: CustomQuestion) {
    setEditingId(q.id);
    setEditValue(q.text);
  }

  function saveEdit(id: string) {
    setQuestions(questions.map((q) => (q.id === id ? { ...q, text: editValue } : q)));
    setEditingId(null);
  }

  const canContinue = questions.length > 0;

  return (
    <div className="mx-auto max-w-3xl px-6 md:px-8 py-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight mb-2">
        Add your own questions
      </h1>
      <p className="text-sm text-[var(--muted)] mb-8">
        Paste questions, upload a text file, or drag one in. You&apos;ll be quizzed on exactly these.
      </p>

      {/* Upload area */}
      <Card
        className={`mb-6 border-dashed transition-colors ${dragOver ? "border-[var(--violet)] bg-[var(--violet)]/5" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
          <Upload size={24} className="text-[var(--muted)]" />
          <p className="text-sm text-[var(--text)]">
            Drag & drop a .txt file, or{" "}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-[var(--violet)] font-medium hover:underline"
            >
              browse
            </button>
          </p>
          <p className="text-xs text-[var(--muted)]">One question per line</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>
      </Card>

      {/* Paste textarea */}
      <Card className="mb-6">
        <p className="text-sm font-medium mb-3">Or paste questions</p>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={"Tell me about yourself.\nWhy do you want this role?\n..."}
          rows={4}
          className="w-full rounded-xl bg-[var(--surface-2)] border border-[var(--line)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--violet)] resize-none"
        />
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="secondary" onClick={addFromTextarea} disabled={!draft.trim()}>
            <Plus size={14} /> Add to list
          </Button>
        </div>
      </Card>

      {/* Preview list */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium">
            Your questions <span className="text-[var(--muted)]">({questions.length})</span>
          </p>
          {questions.length > 0 && (
            <button
              onClick={() => setQuestions([])}
              className="text-xs text-rose-400 hover:underline"
            >
              Clear all
            </button>
          )}
        </div>

        {questions.length === 0 ? (
          <EmptyState
            title="No questions yet"
            description="Add at least one question above to continue to the study screen."
          />
        ) : (
          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {questions.map((q, i) => (
                <motion.div
                  key={q.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)]/60 px-4 py-3"
                >
                  <span className="text-xs font-mono-data text-[var(--muted)] w-5 shrink-0">
                    {i + 1}
                  </span>
                  {editingId === q.id ? (
                    <input
                      autoFocus
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveEdit(q.id)}
                      className="flex-1 bg-transparent border-b border-[var(--violet)] text-sm text-[var(--text)] outline-none"
                    />
                  ) : (
                    <span className="flex-1 text-sm text-[var(--text)]">{q.text}</span>
                  )}
                  <Badge tone="neutral" className="shrink-0">
                    {q.source}
                  </Badge>
                  {editingId === q.id ? (
                    <button onClick={() => saveEdit(q.id)} className="text-emerald-400 shrink-0">
                      <Check size={14} />
                    </button>
                  ) : (
                    <button
                      onClick={() => startEdit(q)}
                      className="text-[var(--muted)] hover:text-[var(--text)] shrink-0"
                      aria-label="Edit question"
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => removeQuestion(q.id)}
                    className="text-[var(--muted)] hover:text-rose-400 shrink-0"
                    aria-label="Delete question"
                  >
                    <Trash2 size={14} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button size="lg" disabled={!canContinue} onClick={() => router.push("/interview/study")}>
          Continue to study screen <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
}
