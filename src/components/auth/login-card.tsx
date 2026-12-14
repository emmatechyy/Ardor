"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthShell, SubmitButton, useApiForm, ErrorText } from "./auth-shell";

export function LoginCard() {
  const { pending, error, submit } = useApiForm();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit("/api/auth/login", { email, password }, () => {
      router.push("/discover");
      router.refresh();
    });
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to your ARDOR workspace."
      footer={
        <>
          New to ARDOR?{" "}
          <Link href="/register" className="text-accent hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="label-base">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input-base" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="label-base">Password</label>
          <input id="password" type="password" required autoComplete="current-password" className="input-base" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <ErrorText error={error} />
        <SubmitButton label="Log in" pendingLabel="Logging in…" pending={pending} />
      </form>
    </AuthShell>
  );
}