"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import type { MailTemplate } from "@/lib/cms-types";
import { fillTemplate, templateFields } from "@/lib/mail-templates";

const input =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 text-[0.95rem] text-ink outline-none placeholder:text-slate-500 focus:border-brand focus:ring-4 focus:ring-emerald-100";
const label = "text-sm font-medium text-ink";

const sample = { name: "Nadia Rahman", company: "Orbit Learning", projectType: "Platform engineering" };

type Draft = { id?: string; name: string; subject: string; body: string };

export default function MailTemplates({
  initialTemplates,
  mailReady,
  mailbox,
}: {
  initialTemplates: MailTemplate[];
  mailReady: boolean;
  mailbox: string;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState(initialTemplates);
  const [draft, setDraft] = useState<Draft>(initialTemplates[0] ?? { name: "", subject: "", body: "" });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [checking, setChecking] = useState(false);
  const [check, setCheck] = useState<{ ok: boolean; message: string } | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const saved = templates.find((item) => item.id === draft.id);
  const dirty =
    !saved || saved.name !== draft.name || saved.subject !== draft.subject || saved.body !== draft.body;

  function pick(next: Draft) {
    setDraft(next);
    setConfirmDelete(false);
  }

  async function checkMail() {
    setChecking(true);
    setCheck(null);
    const response = await fetch("/api/cms/mail").catch(() => null);
    const payload = await response?.json().catch(() => null);
    setChecking(false);
    setCheck(
      response?.ok && payload
        ? payload
        : { ok: false, message: "Could not run the check. Reload the page and try again." },
    );
  }

  async function save() {
    setSaving(true);
    const response = await fetch("/api/cms/mail-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const payload = await response.json().catch(() => ({}));
    setSaving(false);
    if (!response.ok) {
      setToast({ tone: "error", text: payload.error ?? "Could not save the template." });
      return;
    }
    const item = payload as MailTemplate;
    setTemplates((current) =>
      current.some((entry) => entry.id === item.id)
        ? current.map((entry) => (entry.id === item.id ? item : entry))
        : [...current, item],
    );
    setDraft(item);
    setToast({ tone: "ok", text: "Template saved." });
    router.refresh();
  }

  async function remove() {
    if (!draft.id) return;
    const response = await fetch(`/api/cms/mail-templates?id=${encodeURIComponent(draft.id)}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      setToast({ tone: "error", text: "Could not delete the template." });
      return;
    }
    const rest = templates.filter((item) => item.id !== draft.id);
    setTemplates(rest);
    pick(rest[0] ?? { name: "", subject: "", body: "" });
    setToast({ tone: "ok", text: "Template deleted." });
    router.refresh();
  }

  const extras = { senderName: "Your name", bookingUrl: "https://liminovalabs.io/book" };

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-3xl text-[0.95rem] text-slate-600">
        These messages appear in the “Email” box when you open a lead. Pick one there, change
        anything you like, then send.{" "}
        {mailReady ? (
          <>
            Emails go out from <strong className="font-medium text-ink">{mailbox}</strong>.
          </>
        ) : (
          <strong className="font-medium text-red-700">
            Mail is not set up on this environment, so nothing can be sent yet.
          </strong>
        )}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={checking}
          onClick={() => void checkMail()}
          className="inline-flex h-11 items-center rounded-full border border-slate-300 bg-white px-5 text-[0.95rem] font-medium text-ink hover:bg-slate-50 disabled:opacity-60"
        >
          {checking ? "Checking…" : "Check mail connection"}
        </button>
        <p
          aria-live="polite"
          className={`text-[0.95rem] font-medium ${check?.ok ? "text-brand" : "text-red-700"}`}
        >
          {check?.message}
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[18rem_minmax(0,1fr)_minmax(0,0.9fr)]">
        <nav aria-label="Templates" className="flex flex-col gap-1.5 rounded-3xl border border-slate-200 bg-white p-2.5">
          {templates.map((template) => (
            <button
              key={template.id}
              type="button"
              aria-current={draft.id === template.id ? "true" : undefined}
              onClick={() => pick(template)}
              className={`flex min-h-11 flex-col justify-center rounded-xl px-3 py-2 text-left ${
                draft.id === template.id ? "bg-[#ddf3e6]" : "hover:bg-slate-100"
              }`}
            >
              <span className="text-[0.95rem] font-semibold text-ink">{template.name}</span>
              <span className="truncate text-[0.8125rem] text-slate-600">{template.subject}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => pick({ name: "", subject: "", body: "" })}
            className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 text-[0.95rem] font-medium text-ink hover:bg-slate-50"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            New template
          </button>
        </nav>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {draft.id ? "Edit template" : "New template"}
          </h2>
          <label className="flex flex-col gap-1.5">
            <span className={label}>Name (only you see this)</span>
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              required
              maxLength={60}
              className={`${input} h-11`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={label}>Subject</span>
            <input
              value={draft.subject}
              onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
              required
              maxLength={200}
              className={`${input} h-11`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={label}>Message</span>
            <textarea
              value={draft.body}
              onChange={(event) => setDraft({ ...draft, body: event.target.value })}
              required
              rows={14}
              className={`${input} py-2.5 leading-6`}
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {templateFields.map((field) => (
              <button
                key={field.token}
                type="button"
                title={field.meaning}
                onClick={() => setDraft({ ...draft, body: `${draft.body}${field.token}` })}
                className="rounded-full border border-slate-300 px-2.5 py-1 text-[0.8125rem] font-medium text-slate-700 hover:bg-slate-50"
              >
                {field.token}
              </button>
            ))}
          </div>
          <p className="text-[0.8125rem] text-slate-500">
            Words in double braces are filled in from the lead when you open a message. Click one
            to add it at the end.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving || !dirty}
              className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save template"}
            </button>
            {draft.id ? (
              confirmDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => void remove()}
                    className="inline-flex h-11 items-center rounded-full bg-red-700 px-5 text-[0.95rem] font-medium text-white hover:bg-red-800"
                  >
                    Delete it
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex h-11 items-center rounded-full border border-slate-300 px-5 text-[0.95rem] font-medium text-ink"
                  >
                    Keep
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-[0.95rem] font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  Delete
                </button>
              )
            ) : null}
          </div>
        </form>

        <section aria-label="Preview" className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Preview</h2>
          <p className="text-[0.8125rem] text-slate-500">
            Shown with a sample lead: {sample.name}, {sample.company}.
          </p>
          <p className="border-b border-slate-200 pb-3 text-[0.95rem] font-semibold text-ink">
            {fillTemplate(draft.subject, sample, extras) || "Subject"}
          </p>
          <p className="whitespace-pre-wrap text-[0.95rem] leading-6 text-slate-800">
            {fillTemplate(draft.body, sample, extras) || "Your message appears here."}
          </p>
        </section>
      </div>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
        {toast ? (
          <p
            className={`pointer-events-auto rounded-full px-5 py-3 text-[0.95rem] font-medium text-white shadow-xl ${
              toast.tone === "ok" ? "bg-ink" : "bg-red-700"
            }`}
          >
            {toast.text}
          </p>
        ) : null}
      </div>
    </div>
  );
}
