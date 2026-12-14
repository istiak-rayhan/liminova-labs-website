"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail, Plus, Search } from "lucide-react";
import {
  callApi,
  DeleteButton,
  Dialog,
  Drawer,
  Field,
  MailComposer,
  MailHistory,
  ui,
  useToast,
  type MailSetup,
} from "@/components/admin/kit";
import type { CmsLead, LeadStage } from "@/lib/cms-types";
import { projectTypes } from "@/lib/contact-schema";
import { leadStages } from "@/lib/report";

const stageTone: Record<LeadStage, string> = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-amber-100 text-amber-900",
  call: "bg-amber-100 text-amber-900",
  proposal: "bg-amber-100 text-amber-900",
  won: "bg-emerald-100 text-emerald-900",
  lost: "bg-slate-200 text-slate-700",
};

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
  setup,
  canConvert = false,
  canDelete = false,
  openLeadId,
  startNew = false,
}: {
  initialLeads: CmsLead[];
  setup: MailSetup;
  canConvert?: boolean;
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
  const [converting, setConverting] = useState(false);
  const toast = useToast();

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

  const keep = (saved: CmsLead) =>
    setLeads((current) => current.map((lead) => (lead.id === saved.id ? saved : lead)));

  async function patch(id: string, change: { stage?: LeadStage; notes?: string }, done: string) {
    const result = await callApi<CmsLead>("/api/cms/leads", "POST", { id, ...change });
    if (result.error !== null) {
      toast.fail(result.error);
      return;
    }
    keep(result.data);
    toast.ok(done);
    router.refresh();
  }

  async function create(form: FormData) {
    const result = await callApi<CmsLead>(
      "/api/cms/leads",
      "PUT",
      Object.fromEntries(form.entries()),
    );
    if (result.error !== null) {
      toast.fail(result.error);
      return;
    }
    setLeads((current) => [result.data, ...current]);
    setCreating(false);
    toast.ok("Lead added to New.");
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
            className={`${ui.input} h-11 rounded-full pl-10`}
          />
        </div>
        <button type="button" onClick={() => setCreating(true)} className={ui.dark}>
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
          <button type="button" onClick={() => setCreating(true)} className={`${ui.dark} mt-5`}>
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
                    onClick={() => setOpenId(lead.id)}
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

      {open ? (
        <Drawer
          key={open.id}
          title={open.name}
          subtitle={
            <>
              {open.company} ·{" "}
              <a href={`mailto:${open.email}`} className="text-brand underline underline-offset-2">
                {open.email}
              </a>
            </>
          }
          onClose={() => setOpenId(null)}
        >
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Stage">
              <select
                value={open.stage}
                onChange={(event) => {
                  const next = event.target.value as LeadStage;
                  const name = leadStages.find((item) => item.id === next)?.label ?? next;
                  void patch(open.id, { stage: next }, `Moved to ${name}.`);
                }}
                className={`${ui.input} h-11 w-44`}
              >
                {leadStages.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            {canConvert ? (
              <button
                type="button"
                disabled={converting}
                onClick={async () => {
                  setConverting(true);
                  const result = await callApi<{ lead: CmsLead; projectId: string }>(
                    "/api/cms/leads",
                    "POST",
                    { id: open.id, action: "convert" },
                  );
                  setConverting(false);
                  if (result.error !== null) toast.fail(result.error);
                  else router.push(`/admin/projects/${encodeURIComponent(result.data.projectId)}`);
                }}
                className={ui.light}
              >
                {converting ? "Creating…" : "Convert to project"}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : null}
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

          <Notes saved={open.notes} onSave={(notes) => patch(open.id, { notes }, "Notes saved.")} />

          <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Mail aria-hidden="true" className="h-4 w-4" />
              Email {open.name.split(/\s+/)[0]}
            </h3>
            <MailComposer
              person={open}
              email={open.email}
              setup={setup}
              onSend={async (message) => {
                const result = await callApi<CmsLead>("/api/cms/mail", "POST", {
                  leadId: open.id,
                  ...message,
                });
                if (result.error !== null) {
                  toast.fail(result.error);
                  return false;
                }
                keep(result.data);
                toast.ok(`Email sent to ${result.data.email}.`);
                router.refresh();
                return true;
              }}
            />
          </section>

          <MailHistory emails={open.emails} />

          {canDelete ? (
            <section className="mt-auto border-t border-slate-200 pt-5">
              <DeleteButton
                label="Delete lead"
                question={`Delete ${open.name} and the email history?`}
                onDelete={async () => {
                  const result = await callApi(
                    `/api/cms/leads?id=${encodeURIComponent(open.id)}`,
                    "DELETE",
                  );
                  if (result.error !== null) {
                    toast.fail(result.error);
                    return;
                  }
                  setOpenId(null);
                  setLeads((current) => current.filter((lead) => lead.id !== open.id));
                  toast.ok(`${open.name} deleted.`);
                  router.refresh();
                }}
              />
            </section>
          ) : null}
        </Drawer>
      ) : null}

      {creating ? (
        <Dialog title="New lead" onClose={() => setCreating(false)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void create(new FormData(event.currentTarget));
            }}
            className="flex flex-col gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input name="name" required minLength={2} className={`${ui.input} h-11`} />
              </Field>
              <Field label="Email">
                <input name="email" type="email" required className={`${ui.input} h-11`} />
              </Field>
              <Field label="Company">
                <input name="company" required className={`${ui.input} h-11`} />
              </Field>
              <Field label="Needs">
                <select name="projectType" className={`${ui.input} h-11`}>
                  {projectTypes.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="What they asked for">
              <textarea name="message" required minLength={5} rows={4} className={`${ui.input} py-2.5`} />
            </Field>
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setCreating(false)} className={ui.light}>
                Cancel
              </button>
              <button type="submit" className={ui.dark}>
                Add lead
              </button>
            </div>
          </form>
        </Dialog>
      ) : null}
      {toast.view}
    </div>
  );
}

function Notes({ saved, onSave }: { saved: string; onSave: (notes: string) => Promise<void> }) {
  const [notes, setNotes] = useState(saved);
  return (
    <section className="flex flex-col items-start gap-2.5">
      <Field label="Private notes" className="w-full">
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          placeholder="What was said, what to do next"
          className={`${ui.input} py-2.5`}
        />
      </Field>
      <button
        type="button"
        disabled={notes === saved}
        onClick={() => void onSave(notes)}
        className={ui.light}
      >
        Save notes
      </button>
    </section>
  );
}
