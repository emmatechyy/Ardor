"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useApiForm, ErrorText } from "@/components/auth/auth-shell";

export function NewCampaignButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useApiForm();
  const [form, setForm] = useState({ name: "", objective: "", targetAudience: "", status: "DRAFT" });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit(
      `/api/projects/${projectId}/campaigns`,
      { ...form },
      () => {
        setOpen(false);
        setForm({ name: "", objective: "", targetAudience: "", status: "DRAFT" });
        router.refresh();
      },
    );
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-bg hover:opacity-90">
        <Plus size={15} /> New campaign
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-base font-semibold">New campaign</h2>
            <form onSubmit={onSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="c-name" className="label-base">Name</label>
                <input id="c-name" required minLength={2} className="input-base" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label htmlFor="c-obj" className="label-base">Objective</label>
                <input id="c-obj" required minLength={3} className="input-base" value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} />
              </div>
              <div>
                <label htmlFor="c-aud" className="label-base">Target audience</label>
                <input id="c-aud" required minLength={2} className="input-base" value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })} />
              </div>
              <div>
                <label htmlFor="c-status" className="label-base">Status</label>
                <select id="c-status" className="input-base" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="DRAFT">Draft</option>
                  <option value="PLANNED">Planned</option>
                  <option value="ACTIVE">Active</option>
                </select>
              </div>
              <ErrorText error={error} />
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-line px-3 py-2 text-sm text-muted hover:bg-elevated">Cancel</button>
                <button type="submit" disabled={pending} className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50">
                  {pending ? "Creating…" : "Create campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}