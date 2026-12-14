"use client";

import { useState, type FormEvent } from "react";
import { Send, Sparkles } from "lucide-react";

const SUGGESTIONS = [
  "Find grants for my project",
  "What hackathons match my project?",
  "Summarize recent signals",
  "Prepare a distribution plan",
];

export function Assistant({ projects }: { projects: { id: string; name: string }[] }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [pending, setPending] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ usedLiveAi: boolean; intent: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function ask(p?: string) {
    const q = p ?? prompt;
    if (!q.trim()) return;
    setPending(true);
    setError(null);
    setPrompt(q);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: q, projectId: projectId || null }),
      });
      const body = (await res.json()) as { answer?: string; usedLiveAi?: boolean; intent?: string; error?: string };
      if (!res.ok || !body.answer) {
        setError(body.error ?? "The assistant could not answer. Try again.");
      } else {
        setAnswer(body.answer);
        setMeta({ usedLiveAi: Boolean(body.usedLiveAi), intent: body.intent ?? "general" });
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setPending(false);
  }

  return (
    <div className="mt-6">
      {projects.length > 0 && (
        <div className="mb-4">
          <label htmlFor="ai-project" className="label-base">Project context</label>
          <select id="ai-project" className="input-base w-auto" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about opportunities, matches, or growth planning…"
          className="input-base flex-1"
          aria-label="Ask the assistant"
        />
        <button type="submit" disabled={pending} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50">
          <Send size={14} /> {pending ? "Thinking…" : "Ask"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => ask(s)} className="rounded-full border border-line px-2.5 py-1 text-2xs text-muted hover:bg-elevated hover:text-fg">
            {s}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</p>}

      {answer && (
        <div className="card mt-5 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Sparkles size={13} className="text-accent" /> Answer
            </p>
            {meta && (
              <span className={`rounded-full border px-2 py-0.5 text-2xs ${meta.usedLiveAi ? "border-warning/40 text-warning" : "border-line text-muted"}`}>
                {meta.usedLiveAi ? "AI-generated · grounded in ARDOR data" : "deterministic · from ARDOR data"}
              </span>
            )}
          </div>
          <div className="prose-invert mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted [&_strong]:text-fg">
            {answer}
          </div>
          <p className="mt-4 border-t border-line pt-2.5 text-2xs text-muted/60">
            Scores and matches come from ARDOR&apos;s deterministic engine. Verify deadlines on official sources before acting.
          </p>
        </div>
      )}
    </div>
  );
}