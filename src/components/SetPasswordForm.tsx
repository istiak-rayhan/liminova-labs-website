"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthCard, { authButton, authInput } from "@/components/AuthCard";

export default function SetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const token = window.location.hash.slice(1);
    if (!token) {
      setError("This link is incomplete. Open it again from your email.");
      return;
    }
    if (password !== again) {
      setError("The two passwords are not the same.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Could not save the password. Try again.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("No connection. Check your internet and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AuthCard title="Choose a password" text="Use at least 10 characters. A short sentence is easy to remember.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">New password</span>
          <input
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={authInput}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">Type it again</span>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={again}
            onChange={(event) => setAgain(event.target.value)}
            className={authInput}
          />
        </label>
        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={saving} className={authButton}>
          {saving ? "Saving…" : "Save and sign in"}
        </button>
      </form>
    </AuthCard>
  );
}
