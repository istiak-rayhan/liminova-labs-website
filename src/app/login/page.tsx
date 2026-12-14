"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import AuthCard, { authButton, authInput } from "@/components/AuthCard";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "forgot" | "sent">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const forgot = mode === "forgot";
    try {
      const response = await fetch(forgot ? "/api/auth/forgot" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(forgot ? { email } : { email, password }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "That did not work. Try again.");
        return;
      }
      if (forgot) {
        setMode("sent");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }

  const go = (next: "login" | "forgot") => {
    setMode(next);
    setError("");
  };
  const textButton =
    "min-h-11 self-center px-3 font-medium text-brand underline-offset-4 hover:underline";

  if (mode === "sent") {
    return (
      <AuthCard
        title="Check your email"
        text={`If ${email} belongs to a team member, a link to choose a new password is on its way. It works for 2 hours.`}
      >
        <div className="flex flex-col">
          <button type="button" onClick={() => go("login")} className={textButton}>
            Back to sign in
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={mode === "login" ? "Sign in" : "Reset your password"}
      text={
        mode === "login"
          ? "For the Liminova Labs team."
          : "Enter your login email and we will send you a link."
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={authInput}
            autoComplete="username"
          />
        </label>
        {mode === "login" ? (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={authInput}
              autoComplete="current-password"
            />
          </label>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={loading} className={authButton}>
          {loading ? "One moment…" : mode === "login" ? "Sign in" : "Send the link"}
        </button>
        <button
          type="button"
          onClick={() => go(mode === "login" ? "forgot" : "login")}
          className={textButton}
        >
          {mode === "login" ? "Forgot your password?" : "Back to sign in"}
        </button>
      </form>
    </AuthCard>
  );
}
