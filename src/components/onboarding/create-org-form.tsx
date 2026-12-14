"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useApiForm, ErrorText } from "@/components/auth/auth-shell";

export function CreateOrgForm() {
  const router = useRouter();
  const { pending, error, submit } = useApiForm();
  const [name, setName] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit("/api/organizations", { name }, () => {
      router.push("/projects");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
      <div>
        <label htmlFor="org-name" className="label-base">Organization name</label>
        <input id="org-name" required minLength={2} maxLength={80} className="input-base" placeholder="e.g. Nova Labs" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <ErrorText error={error} />
      <button type="submit" disabled={pending} className="w-full rounded-md bg-accent px-3 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50">
        {pending ? "Creating…" : "Create organization"}
      </button>
      <p className="text-2xs text-muted/70">You&apos;ll be the owner and can invite team members from Settings.</p>
    </form>
  );
}