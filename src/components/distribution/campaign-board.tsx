"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

interface ActivityView {
  id: string;
  title: string;
  details: string | null;
  assigneeId: string | null;
  dueDate: string | null;
  status: string;
  outcome: string | null;
}

const STATUSES = [
  { value: "TODO", label: "To do" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "DONE", label: "Done" },
  { value: "BLOCKED", label: "Blocked" },
] as const;

export function CampaignBoard({
  projectId,
  campaignId,
  status: campaignStatus,
  activities,
  members,
}: {
  projectId: string;
  campaignId: string;
  status: string;
  activities: ActivityView[];
  members: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function addActivity(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/projects/${projectId}/campaigns/${campaignId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, assigneeId: assigneeId || null, dueDate: dueDate ? new Date(dueDate).toISOString() : null, status: "TODO" }),
    });
    setBusy(false);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "Failed to add activity.");
      return;
    }
    setShowAdd(false);
    setTitle("");
    setAssigneeId("");
    setDueDate("");
    router.refresh();
  }

  async function setActivityStatus(activityId: string, newStatus: string) {
    setBusy(true);
    await fetch(`/api/projects/${projectId}/campaigns/${campaignId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityId, status: newStatus }),
    });
    setBusy(false);
    router.refresh();
  }

  async function setCampaignStatus(newStatus: string) {
    setBusy(true);
    await fetch(`/api/projects/${projectId}/campaigns/${campaignId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    setBusy(false);
    router.refresh();
  }

  const memberName = (id: string | null) => members.find((m) => m.id === id)?.name ?? "—";

  return (
    <div className="mt-4">
      {/* Campaign status control */}
      <div className="flex flex-wrap items-center gap-1.5">
        {["DRAFT", "PLANNED", "ACTIVE", "PAUSED", "COMPLETED"].map((s) => (
          <button
            key={s}
            onClick={() => setCampaignStatus(s)}
            disabled={busy || s === campaignStatus}
            className={`rounded-full border px-2.5 py-0.5 text-2xs transition ${
              s === campaignStatus ? "border-accent/50 bg-accent/10 text-accent" : "border-line text-muted hover:bg-elevated hover:text-fg"
            }`}
            aria-pressed={s === campaignStatus}
          >
            {s.toLowerCase()}
          </button>
        ))}
      </div>

      {/* Activities */}
      {activities.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No activities yet — add the first one below.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-md border border-line bg-bg">
          {activities.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <select
                value={a.status}
                onChange={(e) => setActivityStatus(a.id, e.target.value)}
                disabled={busy}
                aria-label={`Status of ${a.title}`}
                className="rounded border border-line bg-elevated px-1.5 py-1 text-2xs text-fg"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <span className={`min-w-0 flex-1 truncate text-sm ${a.status === "DONE" ? "text-muted line-through" : ""}`}>
                {a.title}
                {a.outcome && <span className="ml-1 text-2xs text-muted/70">({a.outcome})</span>}
              </span>
              <span className="text-2xs text-muted">👤 {memberName(a.assigneeId)}</span>
              <span className="text-2xs text-muted/70">{a.dueDate ? `due ${new Date(a.dueDate).toLocaleDateString()}` : "no due date"}</span>
            </li>
          ))}
        </ul>
      )}

      <button onClick={() => setShowAdd(!showAdd)} className="mt-3 inline-flex items-center gap-1 text-xs text-accent hover:underline">
        <Plus size={13} /> Add activity
      </button>

      {showAdd && (
        <form onSubmit={addActivity} className="mt-3 grid gap-2 rounded-md border border-line bg-bg p-3 sm:grid-cols-[2fr_1fr_auto_auto]">
          <input required placeholder="Activity title" className="input-base text-xs" value={title} onChange={(e) => setTitle(e.target.value)} />
          <select className="input-base text-xs" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} aria-label="Assignee">
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <input type="date" className="input-base text-xs" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" />
          <button type="submit" disabled={busy} className="rounded-md bg-accent px-3 py-2 text-xs font-semibold text-bg hover:opacity-90">
            {busy ? "…" : "Add"}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}