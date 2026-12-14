"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthShell, SubmitButton, useApiForm, ErrorText } from "./auth-shell";

export function RegisterCard() {
  const { pending, error, submit } = useApiForm();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit("/api/auth/register", { name, email, password }, () => {
      router.push("/onboarding");
      router.refresh();
    });
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start discovering opportunities for your project."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="label-base">Full name</label>
          <input id="name" type="text" required minLength={2} autoComplete="name" className="input-base" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="email" className="label-base">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input-base" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="label-base">Password</label>
          <input id="password" type="password" required minLength={8} autoComplete="new-password" className="input-base" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="mt-1 text-2xs text-muted">At least 8 characters, with a letter and a number.</p>
        </div>
        <ErrorText error={error} />
        <SubmitButton label="Create account" pendingLabel="Creating…" pending={pending} />
      </form>
    </AuthShell>
  );
}