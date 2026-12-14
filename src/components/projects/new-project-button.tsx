"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useApiForm, ErrorText } from "@/components/auth/auth-shell";

export function NewProjectButton({ organizations }: { organizations: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useApiForm();

  const [form, setForm] = useState({
    name: "",
    website: "",
    shortDescription: "",
    industry: "",
    stage: "EARLY_STAGE",
    technology: "",
    visibility: "private",
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (organizations.length === 0) return;
    await submit(
      "/api/projects",
      {
        organizationId: organizations[0]!.id,
        name: form.name,
        website: form.website || undefined,
        shortDescription: form.shortDescription,
        industry: form.industry,
        categories: [],
        ecosystems: [],
        stage: form.stage,
        technology: form.technology ? form.technology.split(",").map((t) => t.trim()).filter(Boolean) : [],
        growthObjective: null,
        visibility: form.visibility,
        links: [],
      },
      () => {
        setOpen(false);
        router.refresh();
      },
    );
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-bg hover:opacity-90">
        <Plus size={15} /> New project
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <div className="card w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-base font-semibold">Register a project</h2>
            <p className="mt-0.5 text-xs text-muted">You can complete the full profile afterwards on the project page.</p>
            <form onSubmit={onSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="np-name" className="label-base">Project name</label>
                <input id="np-name" required minLength={2} className="input-base" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label htmlFor="np-website" className="label-base">Website (optional)</label>
                <input id="np-website" type="url" placeholder="https://" className="input-base" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              </div>
              <div>
                <label htmlFor="np-desc" className="label-base">Short description</label>
                <textarea id="np-desc" required minLength={10} rows={2} className="input-base resize-none" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="np-industry" className="label-base">Industry</label>
                  <input id="np-industry" required className="input-base" placeholder="e.g. Developer tools" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="np-stage" className="label-base">Stage</label>
                  <select id="np-stage" className="input-base" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                    <option value="IDEA">Idea</option>
                    <option value="EARLY_STAGE">Early-stage</option>
                    <option value="ESTABLISHED">Established</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="np-tech" className="label-base">Technology (comma-separated, optional)</label>
                <input id="np-tech" className="input-base" placeholder="Rust, TypeScript" value={form.technology} onChange={(e) => setForm({ ...form, technology: e.target.value })} />
              </div>
              <div>
                <label htmlFor="np-org" className="label-base">Organization</label>
                <select id="np-org" className="input-base" value={organizations[0]?.id ?? ""} onChange={() => {}} disabled={organizations.length === 1}>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
                {organizations.length === 0 && (
                  <p className="mt-1 text-xs text-warning">You need an organization first — create one in onboarding.</p>
                )}
              </div>
              <div>
                <label htmlFor="np-vis" className="label-base">Directory visibility</label>
                <select id="np-vis" className="input-base" value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                  <option value="private">Private (only my org)</option>
                  <option value="org">Organization</option>
                  <option value="public">Public (listed in Discover)</option>
                </select>
              </div>
              <ErrorText error={error} />
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-line px-3 py-2 text-sm text-muted hover:bg-elevated">
                  Cancel
                </button>
                <button type="submit" disabled={pending || organizations.length === 0} className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50">
                  {pending ? "Creating…" : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}