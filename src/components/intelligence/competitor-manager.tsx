"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface CompetitorView {
  id: string;
  name: string;
  website: string | null;
  notes: string | null;
  isArdorProject: boolean;
  announcements: { id: string; title: string; summary: string | null; url: string | null; announcedAt: Date | string }[];
}

export function CompetitorManager({ projectId, competitors }: { projectId: string; competitors: CompetitorView[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");

  const [announceFor, setAnnounceFor] = useState<string | null>(null);
  const [ann, setAnn] = useState({ title: "", summary: "", url: "" });

  async function addCompetitor(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/projects/${projectId}/intelligence`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, website: website || undefined }),
    });
    setBusy(false);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "Failed to add competitor.");
      return;
    }
    setShowAdd(false);
    setName("");
    setWebsite("");
    router.refresh();
  }

  async function removeCompetitor(id: string) {
    setBusy(true);
    await fetch(`/api/projects/${projectId}/competitors/${id}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  async function addAnnouncement(e: FormEvent, competitorId: string) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/projects/${projectId}/competitors/${competitorId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: ann.title,
        summary: ann.summary || undefined,
        url: ann.url || undefined,
        announcedAt: new Date().toISOString(),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Failed to record announcement.");
      return;
    }
    setAnnounceFor(null);
    setAnn({ title: "", summary: "", url: "" });
    router.refresh();
  }

  return (
    <div className="mt-4">
      {competitors.length === 0 ? (
        <p className="text-sm text-muted">Not watching anyone yet. Add competitors to track their announcements and public activity.</p>
      ) : (
        <ul className="space-y-3">
          {competitors.map((c) => (
            <li key={c.id} className="rounded-md border border-line bg-bg p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">
                    {c.name} {c.isArdorProject && <Badge tone="accent">on ARDOR</Badge>}
                  </p>
                  {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline">{c.website}</a>}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setAnnounceFor(announceFor === c.id ? null : c.id)} className="rounded p-1 text-muted hover:bg-elevated hover:text-fg" aria-label="Record announcement">
                    <Plus size={14} />
                  </button>
                  <button onClick={() => removeCompetitor(c.id)} disabled={busy} className="rounded p-1 text-muted hover:bg-elevated hover:text-danger" aria-label={`Remove ${c.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {c.announcements.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {c.announcements.slice(0, 3).map((a) => (
                    <li key={a.id} className="text-xs text-muted">
                      <span className="text-fg">{a.title}</span>
                      {a.summary && <span> — {a.summary}</span>}
                      <span className="text-muted/60"> · {formatDate(a.announcedAt)}</span>
                      {a.url && <a href={a.url} target="_blank" rel="noopener noreferrer" className="ml-1 text-accent hover:underline">↗</a>}
                    </li>
                  ))}
                </ul>
              )}
              {announceFor === c.id && (
                <form onSubmit={(e) => addAnnouncement(e, c.id)} className="mt-3 space-y-2 border-t border-line pt-3">
                  <input required placeholder="Announcement title" className="input-base text-xs" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} />
                  <input placeholder="Summary (optional)" className="input-base text-xs" value={ann.summary} onChange={(e) => setAnn({ ...ann, summary: e.target.value })} />
                  <input placeholder="Source URL (optional)" type="url" className="input-base text-xs" value={ann.url} onChange={(e) => setAnn({ ...ann, url: e.target.value })} />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setAnnounceFor(null)} className="rounded border border-line px-2 py-1 text-2xs text-muted">Cancel</button>
                    <button type="submit" disabled={busy} className="rounded bg-accent px-2.5 py-1 text-2xs font-semibold text-bg">Record</button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      <button onClick={() => setShowAdd(!showAdd)} className="mt-3 inline-flex items-center gap-1 text-xs text-accent hover:underline">
        <Plus size={13} /> Add competitor
      </button>

      {showAdd && (
        <form onSubmit={addCompetitor} className="mt-3 space-y-2 rounded-md border border-line bg-bg p-3">
          <input required placeholder="Competitor name" className="input-base text-xs" value={name} onChange={(e) => setName(e.target.value)} />
          <input placeholder="Website (optional)" type="url" className="input-base text-xs" value={website} onChange={(e) => setWebsite(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded border border-line px-2 py-1 text-2xs text-muted">Cancel</button>
            <button type="submit" disabled={busy} className="rounded bg-accent px-2.5 py-1 text-2xs font-semibold text-bg">{busy ? "Adding…" : "Add"}</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}