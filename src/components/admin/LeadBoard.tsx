"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Plus, Search, Send, Trash2, X } from "lucide-react";
import type { CmsLead, LeadStage, MailTemplate } from "@/lib/cms-types";
import { projectTypes } from "@/lib/contact-schema";
import { fillTemplate } from "@/lib/mail-templates";
import { leadStages } from "@/lib/report";

const stageTone: Record<LeadStage, string> = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-amber-100 text-amber-900",
  call: "bg-amber-100 text-amber-900",
  proposal: "bg-amber-100 text-amber-900",
  won: "bg-emerald-100 text-emerald-900",
  lost: "bg-slate-200 text-slate-700",
};

const input =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 text-[0.95rem] text-ink outline-none placeholder:text-slate-500 focus:border-brand focus:ring-4 focus:ring-emerald-100";
const label = "text-sm font-medium text-ink";
const darkButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60";
const lightButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-[0.95rem] font-medium text-ink hover:bg-slate-50 disabled:opacity-60";

function age(iso: string) {
  const hours = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000));
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days}d ago` : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function LeadBoard({
  initialLeads,
  templates,
  mailReady,
  senderName,
  bookingUrl,
  canDelete = false,
  openLeadId,
  startNew = false,
}: {
  initialLeads: CmsLead[];
  templates: MailTemplate[];
  mailReady: boolean;
  senderName: string;
  bookingUrl: string;
  canDelete?: boolean;
  openLeadId?: string;
  startNew?: boolean;
}) {
  const router = useRouter();
  const [leads, setLeads] = useState(initialLeads);
  const [filter, setFilter] = useState("");
  const [openId, setOpenId] = useState<string | null>(openLeadId ?? null);
  const [creating, setCreating] = useState(startNew);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<LeadStage | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  // drawer fields
  // A lead opened from a link (search, notification) starts with its saved notes.
  const [notes, setNotes] = useState(
    () => initialLeads.find((lead) => lead.id === openLeadId)?.notes ?? "",
  );
  const [templateId, setTemplateId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const open = leads.find((lead) => lead.id === openId) ?? null;

  const shown = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return leads;
    return leads.filter((lead) =>
      [lead.name, lead.company, lead.email, lead.projectType].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  }, [leads, filter]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenId(null);
        setCreating(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function show(lead: CmsLead) {
    setOpenId(lead.id);
    setNotes(lead.notes);
    setTemplateId("");
    setSubject("");
    setBody("");
    setConfirmDelete(false);
  }

  function applyTemplate(id: string) {
    setTemplateId(id);
    const template = templates.find((item) => item.id === id);
    if (!template || !open) return;
    setSubject(fillTemplate(template.subject, open, { senderName, bookingUrl }));
    setBody(fillTemplate(template.body, open, { senderName, bookingUrl }));
  }

  async function patch(id: string, change: { stage?: LeadStage; notes?: string }, done: string) {
    const response = await fetch("/api/cms/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...change }),
    });
    if (!response.ok) {
      setToast({ tone: "error", text: "Could not update that lead." });
      return;
    }
    const saved = (await response.json()) as CmsLead;
    setLeads((current) => current.map((lead) => (lead.id === saved.id ? saved : lead)));
    setToast({ tone: "ok", text: done });
    router.refresh();
  }

  async function send() {
    if (!open) return;
    setSending(true);
    const response = await fetch("/api/cms/mail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        leadId: open.id,
        subject,
        body,
        template: templates.find((item) => item.id === templateId)?.name,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    setSending(false);
    if (!response.ok) {
      setToast({ tone: "error", text: payload.error ?? "The email was not sent." });
      return;
    }
    const saved = payload as CmsLead;
    setLeads((current) => current.map((lead) => (lead.id === saved.id ? saved : lead)));
    setSubject("");
    setBody("");
    setTemplateId("");
    setToast({ tone: "ok", text: `Email sent to ${saved.email}.` });
    router.refresh();
  }

  async function remove(id: string) {
    const response = await fetch(`/api/cms/leads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!response.ok) {
      setToast({ tone: "error", text: "Could not delete that lead." });
      return;
    }
    setLeads((current) => current.filter((lead) => lead.id !== id));
    setOpenId(null);
    setToast({ tone: "ok", text: "Lead deleted." });
    router.refresh();
  }

  async function create(form: FormData) {
    const response = await fetch("/api/cms/leads", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setToast({ tone: "error", text: payload.error ?? "Could not add that lead." });
      return;
    }
    setLeads((current) => [payload as CmsLead, ...current]);
    setCreating(false);
    setToast({ tone: "ok", text: "Lead added to New." });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto max-w-2xl text-[0.95rem] text-slate-600">
          Every brief from the site lands in New. Drag a card to move it, or open it to reply.
        </p>
        <div className="relative w-full sm:w-64">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          />
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter leads"
            placeholder="Filter leads"
            className={`${input} h-11 rounded-full pl-10`}
          />
        </div>
        <button type="button" onClick={() => setCreating(true)} className={darkButton}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          New lead
        </button>
      </div>

      {leads.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-display text-xl font-semibold text-ink">No briefs yet</p>
          <p className="mx-auto mt-2 max-w-md text-[0.95rem] text-slate-600">
            Submissions from the contact form and bookings appear here. You can also add a lead
            you met elsewhere.
          </p>
          <button type="button" onClick={() => setCreating(true)} className={`${darkButton} mt-5`}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            New lead
          </button>
        </div>
      ) : (
        <div className="grid auto-cols-[minmax(15.5rem,1fr)] grid-flow-col items-start gap-3 overflow-x-auto pb-2">
          {leadStages.map((stage) => {
            const column = shown.filter((lead) => lead.stage === stage.id);
            return (
              <section
                key={stage.id}
                aria-label={stage.label}
                onDragOver={(event) => {
                  if (!dragId) return;
                  event.preventDefault();
                  setOverStage(stage.id);
                }}
                onDragLeave={() => setOverStage((value) => (value === stage.id ? null : value))}
                onDrop={(event) => {
                  event.preventDefault();
                  const lead = leads.find((item) => item.id === dragId);
                  setDragId(null);
                  setOverStage(null);
                  if (lead && lead.stage !== stage.id) {
                    void patch(lead.id, { stage: stage.id }, `${lead.name} moved to ${stage.label}.`);
                  }
                }}
                className={`flex min-h-40 flex-col gap-2.5 rounded-2xl border p-2.5 transition-colors ${
                  overStage === stage.id ? "border-brand bg-emerald-50" : "border-slate-200 bg-slate-100/70"
                }`}
              >
                <header className="flex items-center justify-between px-1.5 pt-1">
                  <h2 className="text-sm font-semibold text-ink">{stage.label}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stageTone[stage.id]}`}>
                    {column.length}
                  </span>
                </header>
                {column.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      setDragId(lead.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverStage(null);
                    }}
                    onClick={() => show(lead)}
                    className={`flex cursor-grab flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-[0_1px_2px_rgba(11,18,32,0.06)] hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:cursor-grabbing ${
                      dragId === lead.id ? "opacity-50" : ""
                    }`}
                  >
                    <span className="text-[0.95rem] font-semibold text-ink">{lead.name}</span>
                    <span className="text-sm text-slate-600">{lead.company}</span>
                    <span className="mt-1 w-fit rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900">
                      {lead.projectType}
                    </span>
                    <span className="text-[0.8125rem] text-slate-600">
                      {lead.budget} · {lead.timeline}
                    </span>
                    <span className="mt-1 flex items-center justify-between text-[0.8125rem] text-slate-500">
                      {age(lead.createdAt)}
                      {lead.emails?.length ? (
                        <span className="inline-flex items-center gap-1">
                          <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                          {lead.emails.length}
                          <span className="sr-only"> emails sent</span>
                        </span>
                      ) : null}
                    </span>
                  </button>
                ))}
                {column.length === 0 ? (
                  <p className="px-1.5 pb-2 text-[0.8125rem] text-slate-500">Nothing here.</p>
                ) : null}
              </section>
            );
          })}
        </div>
      )}

      {/* ---------- lead drawer ---------- */}
      {open ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close lead"
            onClick={() => setOpenId(null)}
            className="absolute inset-0 bg-ink/40"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Lead: ${open.name}`}
            className="absolute inset-y-0 right-0 flex w-[min(36rem,100vw)] flex-col bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-7">
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{open.name}</h2>
                <p className="truncate text-[0.95rem] text-slate-600">
                  {open.company} ·{" "}
                  <a href={`mailto:${open.email}`} className="text-brand underline underline-offset-2">
                    {open.email}
                  </a>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpenId(null)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-5 py-6 sm:px-7">
              <div className="flex flex-wrap items-end gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className={label}>Stage</span>
                  <select
                    value={open.stage}
                    onChange={(event) => {
                      const next = event.target.value as LeadStage;
                      const name = leadStages.find((item) => item.id === next)?.label ?? next;
                      void patch(open.id, { stage: next }, `Moved to ${name}.`);
                    }}
                    className={`${input} h-11 w-44`}
                  >
                    {leadStages.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="pb-2.5 text-sm text-slate-500">Received {when(open.createdAt)}</p>
              </div>

              <section className="flex flex-col gap-2.5">
                <h3 className="text-sm font-semibold text-ink">Brief</h3>
                <div className="flex flex-wrap gap-2 text-[0.8125rem]">
                  {[open.projectType, open.budget, open.timeline].map((value, index) => (
                    <span key={index} className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                      {value}
                    </span>
                  ))}
                </div>
                <p className="whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-[0.95rem] leading-6 text-slate-800">
                  {open.message}
                </p>
              </section>

              <section className="flex flex-col gap-2.5">
                <label htmlFor="lead-notes" className="text-sm font-semibold text-ink">
                  Private notes
                </label>
                <textarea
                  id="lead-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  placeholder="What was said, what to do next"
                  className={`${input} py-2.5`}
                />
                <div>
                  <button
                    type="button"
                    disabled={notes === open.notes}
                    onClick={() => void patch(open.id, { notes }, "Notes saved.")}
                    className={lightButton}
                  >
                    Save notes
                  </button>
                </div>
              </section>

              <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Mail aria-hidden="true" className="h-4 w-4" />
                  Email {open.name.split(/\s+/)[0]}
                </h3>
                {mailReady ? (
                  <>
                    <label className="flex flex-col gap-1.5">
                      <span className={label}>Start from a template</span>
                      <select
                        value={templateId}
                        onChange={(event) => applyTemplate(event.target.value)}
                        className={`${input} h-11`}
                      >
                        <option value="">Blank message</option>
                        {templates.map((template) => (
                          <option key={template.id} value={template.id}>
                            {template.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className={label}>Subject</span>
                      <input
                        value={subject}
                        onChange={(event) => setSubject(event.target.value)}
                        className={`${input} h-11`}
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className={label}>Message</span>
                      <textarea
                        value={body}
                        onChange={(event) => setBody(event.target.value)}
                        rows={9}
                        className={`${input} py-2.5 leading-6`}
                      />
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={sending || subject.trim().length < 3 || body.trim().length < 10}
                        onClick={() => void send()}
                        className={darkButton}
                      >
                        <Send aria-hidden="true" className="h-4 w-4" />
                        {sending ? "Sending…" : "Send email"}
                      </button>
                      <p className="text-[0.8125rem] text-slate-500">
                        Goes to {open.email} from the studio mailbox. You can edit everything
                        before sending.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-[0.95rem] text-slate-600">
                    Mail is not set up on this environment, so messages cannot be sent from here.{" "}
                    <a href={`mailto:${open.email}`} className="font-medium text-brand underline underline-offset-2">
                      Open your own mail app
                    </a>
                    .
                  </p>
                )}
              </section>

              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-ink">Emails sent ({open.emails?.length ?? 0})</h3>
                {open.emails?.length ? (
                  <ol className="flex flex-col gap-3">
                    {open.emails.map((email) => (
                      <li key={email.id} className="rounded-2xl border border-slate-200 p-4">
                        <p className="text-[0.95rem] font-semibold text-ink">{email.subject}</p>
                        <p className="text-[0.8125rem] text-slate-500">
                          {when(email.sentAt)} · {email.sentBy}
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

              {canDelete ? (
                <section className="mt-auto border-t border-slate-200 pt-5">
                  {confirmDelete ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-[0.95rem] text-slate-700">
                        Delete {open.name} and the email history? This cannot be undone.
                      </p>
                      <button
                        type="button"
                        onClick={() => void remove(open.id)}
                        className="inline-flex h-11 items-center rounded-full bg-red-700 px-5 text-[0.95rem] font-medium text-white hover:bg-red-800"
                      >
                        Delete lead
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(false)} className={lightButton}>
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-[0.95rem] font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                      Delete lead
                    </button>
                  )}
                </section>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}

      {/* ---------- new lead dialog ---------- */}
      {creating ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setCreating(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <form
            role="dialog"
            aria-modal="true"
            aria-label="New lead"
            onSubmit={(event) => {
              event.preventDefault();
              void create(new FormData(event.currentTarget));
            }}
            className="relative flex max-h-full w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7"
          >
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">New lead</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className={label}>Name</span>
                <input name="name" required minLength={2} className={`${input} h-11`} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Email</span>
                <input name="email" type="email" required className={`${input} h-11`} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Company</span>
                <input name="company" required className={`${input} h-11`} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Needs</span>
                <select name="projectType" className={`${input} h-11`}>
                  {projectTypes.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className={label}>What they asked for</span>
              <textarea name="message" required minLength={5} rows={4} className={`${input} py-2.5`} />
            </label>
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setCreating(false)} className={lightButton}>
                Cancel
              </button>
              <button type="submit" className={darkButton}>
                Add lead
              </button>
            </div>
          </form>
        </div>
      ) : null}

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
