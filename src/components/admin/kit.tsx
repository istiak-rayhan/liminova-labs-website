"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mail, Send, X } from "lucide-react";
import type { LeadEmail, MailTemplate } from "@/lib/cms-types";
import { fillTemplate } from "@/lib/mail-templates";

/** Shared look and behaviour of dashboard controls. */
export const ui = {
  input:
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 text-[0.95rem] text-ink outline-none placeholder:text-slate-500 focus:border-brand focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-50 disabled:text-slate-600",
  label: "text-sm font-medium text-ink",
  dark: "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60",
  light:
    "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-[0.95rem] font-medium text-ink hover:bg-slate-50 disabled:opacity-60",
  danger:
    "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-red-700 px-5 text-[0.95rem] font-medium text-white hover:bg-red-800 disabled:opacity-60",
  quietDanger:
    "inline-flex h-11 items-center gap-2 rounded-full px-3 text-[0.95rem] font-medium text-red-700 hover:bg-red-50",
  card: "rounded-3xl border border-slate-200 bg-white p-5 sm:p-6",
  heading: "font-display text-xl font-semibold tracking-tight text-ink",
} as const;

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className={ui.label}>{label}</span>
      {children}
      {hint ? <span className="text-[0.8125rem] text-slate-500">{hint}</span> : null}
    </label>
  );
}

type Toast = { tone: "ok" | "error"; text: string };

/** A short message at the bottom of the screen. Errors stay a little longer. */
export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.tone === "ok" ? 4500 : 8000);
    return () => clearTimeout(timer);
  }, [toast]);
  const ok = useCallback((text: string) => setToast({ tone: "ok", text }), []);
  const fail = useCallback((text: string) => setToast({ tone: "error", text }), []);
  const view = (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4"
    >
      {toast ? (
        <p
          className={`pointer-events-auto max-w-xl rounded-3xl px-5 py-3 text-[0.95rem] font-medium text-white shadow-xl ${
            toast.tone === "ok" ? "bg-ink" : "bg-red-700"
          }`}
        >
          {toast.text}
        </p>
      ) : null}
    </div>
  );
  return { ok, fail, view };
}

/** Sends JSON and always resolves, so callers handle one shape of failure. */
export async function callApi<T>(
  url: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown,
): Promise<{ data: T; error: null } | { data: null; error: string }> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      return { data: null, error: payload?.error ?? "Something went wrong. Try again." };
    }
    return { data: payload as T, error: null };
  } catch {
    return { data: null, error: "No connection. Check your internet and try again." };
  }
}

const focusable =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keeps keyboard focus inside an open panel and gives it back on close. */
function usePanelFocus(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const panel = ref.current;
    panel?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>(focusable)].filter(
        (item) => item.offsetParent !== null,
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, []);
  return ref;
}

export function Drawer({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = usePanelFocus(onClose);
  return (
    <div className="fixed inset-0 z-50">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute inset-y-0 right-0 flex w-[min(38rem,100vw)] flex-col bg-white shadow-2xl outline-none"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{title}</h2>
            {subtitle ? (
              <div className="truncate text-[0.95rem] text-slate-600">{subtitle}</div>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
      </div>
    </div>
  );
}

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = usePanelFocus(onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-full w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl outline-none sm:p-7"
      >
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** Two steps before anything is deleted. Deleted items can be put back for 30 days. */
export function DeleteButton({
  label,
  question,
  onDelete,
}: {
  label: string;
  question: string;
  onDelete: () => Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={ui.quietDanger}>
        {label}
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-[0.95rem] text-slate-700">
        {question} You can restore it from Recently deleted for 30 days.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await onDelete();
          setBusy(false);
        }}
        className={ui.danger}
      >
        {busy ? "Deleting…" : "Delete"}
      </button>
      <button type="button" onClick={() => setAsking(false)} className={ui.light}>
        Keep
      </button>
    </div>
  );
}

const day = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export type MailSetup = {
  templates: MailTemplate[];
  mailReady: boolean;
  senderName: string;
  bookingUrl: string;
};

/** Write to one person from the studio mailbox, starting from a template if wanted. */
export function MailComposer({
  person,
  email,
  setup,
  startWith,
  onSend,
}: {
  person: { name: string; company: string; projectType: string };
  email: string;
  setup: MailSetup;
  /** Name of the template to load first. */
  startWith?: string;
  onSend: (message: { subject: string; body: string; template?: string }) => Promise<boolean>;
}) {
  const fill = (id: string) => {
    const template = setup.templates.find((item) => item.id === id);
    if (!template) return { id: "", subject: "", body: "" };
    const extras = { senderName: setup.senderName, bookingUrl: setup.bookingUrl };
    return {
      id,
      subject: fillTemplate(template.subject, person, extras),
      body: fillTemplate(template.body, person, extras),
    };
  };
  const [draft, setDraft] = useState(() =>
    fill(setup.templates.find((item) => item.name === startWith)?.id ?? ""),
  );
  const [sending, setSending] = useState(false);

  if (!email) {
    return <p className="text-[0.95rem] text-slate-600">Add an email address above to write to them.</p>;
  }
  if (!setup.mailReady) {
    return (
      <p className="text-[0.95rem] text-slate-600">
        Mail is not set up on this environment, so messages cannot be sent from here.{" "}
        <a href={`mailto:${email}`} className="font-medium text-brand underline underline-offset-2">
          Open your own mail app
        </a>
        .
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <Field label="Start from a template">
        <select
          value={draft.id}
          onChange={(event) => setDraft(fill(event.target.value))}
          className={`${ui.input} h-11`}
        >
          <option value="">Blank message</option>
          {setup.templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Subject">
        <input
          value={draft.subject}
          onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
          className={`${ui.input} h-11`}
        />
      </Field>
      <Field label="Message">
        <textarea
          value={draft.body}
          onChange={(event) => setDraft({ ...draft, body: event.target.value })}
          rows={9}
          className={`${ui.input} py-2.5 leading-6`}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={sending || draft.subject.trim().length < 3 || draft.body.trim().length < 10}
          onClick={async () => {
            setSending(true);
            const sent = await onSend({
              subject: draft.subject,
              body: draft.body,
              template: setup.templates.find((item) => item.id === draft.id)?.name,
            });
            setSending(false);
            if (sent) setDraft({ id: "", subject: "", body: "" });
          }}
          className={ui.dark}
        >
          <Send aria-hidden="true" className="h-4 w-4" />
          {sending ? "Sending…" : "Send email"}
        </button>
        <p className="text-[0.8125rem] text-slate-500">
          Goes to {email} from the studio mailbox. You can edit everything before sending.
        </p>
      </div>
    </div>
  );
}

export function MailHistory({ emails = [] }: { emails?: LeadEmail[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Mail aria-hidden="true" className="h-4 w-4" />
        Emails sent ({emails.length})
      </h3>
      {emails.length ? (
        <ol className="flex flex-col gap-3">
          {emails.map((email) => (
            <li key={email.id} className="rounded-2xl border border-slate-200 p-4">
              <p className="text-[0.95rem] font-semibold text-ink">{email.subject}</p>
              <p className="text-[0.8125rem] text-slate-500">
                {day(email.sentAt)} · {email.sentBy}
                {email.template ? ` · ${email.template}` : ""}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-[0.95rem] leading-6 text-slate-700">
                {email.body}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-[0.95rem] text-slate-500">Nothing sent from the dashboard yet.</p>
      )}
    </section>
  );
}

/** Saves rows as a CSV file. A leading apostrophe stops spreadsheets running cells as formulas. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    const raw = String(value);
    const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const text = `﻿${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
