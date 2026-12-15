"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

/** Shared auth card layout (login/register). */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center gap-2 text-fg">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-bg font-bold">A</span>
          <span className="text-lg font-semibold tracking-tight">ARDOR</span>
        </Link>
        <p className="-mt-5 mb-8 text-sm text-muted">Discover projects on Arc and the wider ecosystem.</p>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-4 text-center text-sm text-muted">{footer}</p>
      </div>
    </div>
  );
}

/** Submit button with loading state. */
export function SubmitButton({ label, pendingLabel, pending }: { label: string; pendingLabel: string; pending: boolean }) {
  return (
    <button type="submit" disabled={pending} className="mt-2 w-full rounded-md bg-accent px-3 py-2 text-sm font-semibold text-bg transition hover:opacity-90 disabled:opacity-50">
      {pending ? pendingLabel : label}
    </button>
  );
}

/** Client-side form wrapper that POSTs JSON and handles API errors. */
export function useApiForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(url: string, data: Record<string, unknown>, onDone?: (res: Response) => void) {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(body.error ?? "Something went wrong. Please try again.");
        setPending(false);
        return;
      }
      onDone?.(res);
      if (!onDone) {
        router.refresh();
        setPending(false);
      }
    } catch {
      setError("Network error. Please check your connection.");
      setPending(false);
    }
  }

  return { pending, error, setError, submit };
}

export function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-3 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
      {error}
    </p>
  );
}