"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Search, Upload } from "lucide-react";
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
import type { CmsOutreach } from "@/lib/cms-types";
import {
  fieldsForStage,
  followUpDue,
  nextFollowUp,
  outreachStages,
  stageOf,
  type OutreachDraft,
  type OutreachStage,
} from "@/lib/outreach";

type Filter = "all" | "due" | OutreachStage;

const PAGE = 50;

const emptyDraft: OutreachDraft = {
  company: "",
  contactName: "",
  email: "",
  phone: "",
  source: "",
  credentials: "",
  approach: "",
  notes: "",
  firstMailSent: false,
  firstMailDate: "",
  secondMailSent: false,
  secondMailDate: "",
  followUpDate: "",
  responded: false,
  aligned: false,
  converted: false,
  wasted: false,
};

function toDraft(row: CmsOutreach): OutreachDraft {
  const draft = { ...emptyDraft };
  for (const key of Object.keys(emptyDraft) as (keyof OutreachDraft)[]) {
    Object.assign(draft, { [key]: row[key] ?? emptyDraft[key] });
  }
  return draft;
}

const shortDate = (iso: string) =>
  iso
    ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : "";

function StageChip({ stage }: { stage: OutreachStage }) {
  const info = outreachStages.find((item) => item.id === stage)!;
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium ${info.tone}`}
    >
      {info.label}
    </span>
  );
}

function Links({ text }: { text: string }) {
  const found = text.match(/https?:\/\/[^\s<>"']+/g) ?? [];
  const links = [...new Set(found.map((url) => url.replace(/[),.;]+$/, "")))];
  if (!links.length) return null;
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1">
      {links.map((url) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="break-all text-sm font-medium text-brand underline underline-offset-2"
        >
          {url.replace(/^https?:\/\//, "")}
        </a>
      ))}
    </p>
  );
}

export default function OutreachDesk({
  initialRows,
  today,
  setup,
  canRemove,
  seesAccess,
  openId: startOpen,
  startFilter = "all",
  startNew = false,
}: {
  initialRows: CmsOutreach[];
  today: string;
  setup: MailSetup;
  canRemove: boolean;
  seesAccess: boolean;
  openId?: string;
  startFilter?: Filter;
  startNew?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState(initialRows);
  const [filter, setFilter] = useState<Filter>(startFilter);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(startOpen ?? null);
  const [adding, setAdding] = useState(startNew);
  const [importing, setImporting] = useState(false);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: rows.length, due: 0 };
    for (const row of rows) {
      const stage = stageOf(row);
      result[stage] = (result[stage] ?? 0) + 1;
      if (followUpDue(row, today)) result.due += 1;
    }
    return result;
  }, [rows, today]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows
      .filter((row) =>
        filter === "all" ? true : filter === "due" ? followUpDue(row, today) : stageOf(row) === filter,
      )
      .filter(
        (row) =>
          !term ||
          [row.company, row.contactName, row.email, row.phone, row.source]
            .join(" ")
            .toLowerCase()
            .includes(term),
      )
      .sort((a, b) =>
        filter === "due"
          ? nextFollowUp(a).localeCompare(nextFollowUp(b))
          : b.updatedAt.localeCompare(a.updatedAt),
      );
  }, [rows, filter, query, today]);

  const open = rows.find((row) => row.id === openId) ?? null;

  const keep = (saved: CmsOutreach) =>
    setRows((current) =>
      current.some((row) => row.id === saved.id)
        ? current.map((row) => (row.id === saved.id ? saved : row))
        : [saved, ...current],
    );

  async function save(draft: OutreachDraft, id?: string) {
    const result = await callApi<CmsOutreach>("/api/cms/outreach", "POST", { ...draft, id });
    if (result.error !== null) {
      toast.fail(result.error);
      return false;
    }
    keep(result.data);
    toast.ok(id ? "Saved." : `${result.data.company} added.`);
    router.refresh();
    return true;
  }

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "due", label: "Follow-up due" },
    ...outreachStages.map(({ id, label }) => ({ id, label })),
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto max-w-2xl text-[0.95rem] text-slate-600">
          Companies you plan to approach. Work through “Follow-up due” each morning.
        </p>
        <button type="button" onClick={() => setImporting(true)} className={ui.light}>
          <Upload aria-hidden="true" className="h-4 w-4" />
          Import CSV
        </button>
        <button type="button" onClick={() => setAdding(true)} className={ui.dark}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          Add cold lead
        </button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div role="group" aria-label="Filter by progress" className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => {
                setFilter(item.id);
                setLimit(PAGE);
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ${
                filter === item.id
                  ? "bg-ink text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {item.label}
              <span className={filter === item.id ? "text-slate-300" : "text-slate-500"}>
                {counts[item.id] ?? 0}
              </span>
            </button>
          ))}
        </div>
        <div className="relative w-full lg:ml-auto lg:w-72 lg:shrink-0">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(PAGE);
            }}
            aria-label="Search cold leads"
            placeholder="Search company, contact, email"
            className={`${ui.input} h-11 rounded-full pl-10`}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className={ui.heading}>
            {rows.length === 0
              ? "No cold leads yet"
              : filter === "due"
                ? "No follow-ups due today"
                : "Nothing matches"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-[0.95rem] text-slate-600">
            {rows.length === 0
              ? "Add the first company you want to approach, or import a list from a spreadsheet."
              : filter === "due"
                ? "A follow-up comes due four days after the first mail, or on the date you set."
                : "Try another filter or a shorter search."}
          </p>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-3xl border border-slate-200 bg-white">
          <table className="w-full min-w-[54rem] text-[0.95rem]">
            <thead className="border-b border-slate-200 text-left text-sm text-slate-600">
              <tr>
                {["Company", "Contact", "Source", "Progress", "Last mail", "Next follow-up"].map(
                  (heading) => (
                    <th key={heading} scope="col" className="px-5 py-3.5 font-medium">
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visible.slice(0, limit).map((row) => {
                const next = nextFollowUp(row);
                const late = followUpDue(row, today);
                return (
                  <tr
                    key={row.id}
                    onClick={() => setOpenId(row.id)}
                    className="cursor-pointer border-t border-slate-100 first:border-t-0 hover:bg-slate-50"
                  >
                    <th scope="row" className="px-5 py-3 text-left">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpenId(row.id);
                        }}
                        className="min-h-9 text-left font-semibold text-ink hover:underline"
                      >
                        {row.company}
                      </button>
                    </th>
                    <td className="px-5 py-3">
                      <span className="block text-ink">{row.contactName || "—"}</span>
                      <span className="block text-sm text-slate-600">{row.email || row.phone}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{row.source || "—"}</td>
                    <td className="px-5 py-3">
                      <StageChip stage={stageOf(row)} />
                    </td>
                    <td className="px-5 py-3 tabular-nums text-slate-600">
                      {shortDate(row.secondMailDate || row.firstMailDate) || "—"}
                    </td>
                    <td
                      className={`px-5 py-3 tabular-nums ${late ? "font-semibold text-red-700" : "text-slate-600"}`}
                    >
                      {next ? (late ? `Due ${shortDate(next)}` : shortDate(next)) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length > limit ? (
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
              <p className="text-sm text-slate-600">
                Showing {limit} of {visible.length}
              </p>
              <button type="button" onClick={() => setLimit(limit + PAGE)} className={ui.light}>
                Show more
              </button>
            </div>
          ) : null}
        </div>
      )}

      {open ? (
        <Drawer
          key={open.id}
          title={open.company}
          subtitle={[open.contactName, open.email].filter(Boolean).join(" · ") || "No contact yet"}
          onClose={() => setOpenId(null)}
        >
          <RowEditor
            row={open}
            today={today}
            seesAccess={seesAccess}
            onSave={(draft) => save(draft, open.id)}
            onConvert={async () => {
              const result = await callApi<{ row: CmsOutreach; leadId: string }>(
                "/api/cms/outreach",
                "POST",
                { action: "convert", id: open.id },
              );
              if (result.error !== null) {
                toast.fail(result.error);
                return;
              }
              router.push(`/admin/leads?lead=${encodeURIComponent(result.data.leadId)}`);
            }}
          />
          <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-ink">
              {open.firstMailSent ? "Write again" : "Send the first mail"}
            </h3>
            <MailComposer
              key={`${open.email}-${open.emails?.length ?? 0}`}
              person={{
                name: open.contactName,
                company: open.company,
                projectType: "",
              }}
              email={open.email}
              setup={setup}
              startWith={
                open.firstMailSent ? "Cold outreach: second mail" : "Cold outreach: first mail"
              }
              onSend={async (message) => {
                const result = await callApi<CmsOutreach>("/api/cms/mail", "POST", {
                  outreachId: open.id,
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
          {canRemove ? (
            <section className="mt-auto border-t border-slate-200 pt-5">
              <DeleteButton
                label="Delete cold lead"
                question={`Delete ${open.company}?`}
                onDelete={async () => {
                  const result = await callApi(
                    `/api/cms/outreach?id=${encodeURIComponent(open.id)}`,
                    "DELETE",
                  );
                  if (result.error !== null) {
                    toast.fail(result.error);
                    return;
                  }
                  setOpenId(null);
                  setRows((current) => current.filter((row) => row.id !== open.id));
                  toast.ok(`${open.company} deleted.`);
                  router.refresh();
                }}
              />
            </section>
          ) : null}
        </Drawer>
      ) : null}

      {adding ? (
        <Drawer title="Add cold lead" onClose={() => setAdding(false)}>
          <RowEditor
            today={today}
            seesAccess={seesAccess}
            onSave={async (draft) => {
              const saved = await save(draft);
              if (saved) setAdding(false);
              return saved;
            }}
          />
        </Drawer>
      ) : null}

      {importing ? (
        <ImportDialog
          onClose={() => setImporting(false)}
          onImport={async (csv) => {
            const result = await callApi<{ created: CmsOutreach[]; skipped: string[] }>(
              "/api/cms/outreach",
              "POST",
              { action: "import", csv },
            );
            if (result.error !== null) return { error: result.error };
            setRows((current) => [...result.data.created, ...current]);
            router.refresh();
            return { added: result.data.created.length, skipped: result.data.skipped };
          }}
        />
      ) : null}
      {toast.view}
    </div>
  );
}

function RowEditor({
  row,
  today,
  seesAccess,
  onSave,
  onConvert,
}: {
  row?: CmsOutreach;
  today: string;
  seesAccess: boolean;
  onSave: (draft: OutreachDraft) => Promise<boolean>;
  onConvert?: () => Promise<void>;
}) {
  const original = row ? toDraft(row) : emptyDraft;
  const [draft, setDraft] = useState(original);
  const [base, setBase] = useState(row?.updatedAt);
  const [busy, setBusy] = useState(false);

  // An email sent from this drawer changes the row. Take over those fields
  // without dropping anything still being typed.
  if (row && row.updatedAt !== base) {
    setBase(row.updatedAt);
    setDraft({
      ...draft,
      firstMailSent: original.firstMailSent,
      firstMailDate: original.firstMailDate,
      secondMailSent: original.secondMailSent,
      secondMailDate: original.secondMailDate,
      followUpDate: original.followUpDate,
      responded: original.responded,
      aligned: original.aligned,
      converted: original.converted,
      wasted: original.wasted,
    });
  }

  const changed = (Object.keys(original) as (keyof OutreachDraft)[]).some(
    (key) => original[key] !== draft[key],
  );
  const set = <K extends keyof OutreachDraft>(key: K, value: OutreachDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const textField = (
    key: "company" | "contactName" | "email" | "phone" | "source",
    label: string,
    type = "text",
  ) => (
    <Field label={label}>
      <input
        type={type}
        value={draft[key]}
        required={key === "company"}
        onChange={(event) => set(key, event.target.value)}
        className={`${ui.input} h-11`}
      />
    </Field>
  );

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        await onSave(draft);
        setBusy(false);
      }}
      className="flex flex-col gap-5"
    >
      {row ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Progress">
            <select
              value={stageOf(draft)}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  ...fieldsForStage(event.target.value as OutreachStage, draft, today),
                })
              }
              className={`${ui.input} h-11`}
            >
              {outreachStages.map((stage) => (
                <option key={stage.id} value={stage.id}>
                  {stage.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Next follow-up" hint="Empty: four days after the first mail.">
            <input
              type="date"
              value={draft.followUpDate}
              onChange={(event) => set("followUpDate", event.target.value)}
              className={`${ui.input} h-11`}
            />
          </Field>
          {draft.firstMailSent ? (
            <Field label="First mail sent on">
              <input
                type="date"
                value={draft.firstMailDate}
                onChange={(event) => set("firstMailDate", event.target.value)}
                className={`${ui.input} h-11`}
              />
            </Field>
          ) : null}
          {draft.secondMailSent ? (
            <Field label="Second mail sent on">
              <input
                type="date"
                value={draft.secondMailDate}
                onChange={(event) => set("secondMailDate", event.target.value)}
                className={`${ui.input} h-11`}
              />
            </Field>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {textField("company", "Company")}
        {textField("contactName", "Contact person")}
        {textField("email", "Email", "email")}
        {textField("phone", "Phone")}
        {textField("source", "Where you found them")}
      </div>
      <Field label="How to approach them">
        <textarea
          value={draft.approach}
          onChange={(event) => set("approach", event.target.value)}
          rows={3}
          className={`${ui.input} py-2.5`}
        />
      </Field>
      <Links text={draft.approach} />
      <Field label="Notes">
        <textarea
          value={draft.notes}
          onChange={(event) => set("notes", event.target.value)}
          rows={3}
          className={`${ui.input} py-2.5`}
        />
      </Field>
      <Links text={draft.notes} />
      {seesAccess ? (
        <>
          <Field
            label="Access notes (leadership only)"
            hint="Who can approve, which portal to use. Keep passwords in a password manager, not here."
          >
            <textarea
              value={draft.credentials}
              onChange={(event) => set("credentials", event.target.value)}
              rows={3}
              className={`${ui.input} py-2.5`}
            />
          </Field>
          <Links text={draft.credentials} />
        </>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy || !draft.company.trim() || (Boolean(row) && !changed)}
          className={ui.dark}
        >
          {busy ? "Saving…" : row ? "Save changes" : "Add cold lead"}
        </button>
        {onConvert && row && !row.converted ? (
          <button
            type="button"
            disabled={busy || changed}
            title={changed ? "Save your changes first" : undefined}
            onClick={async () => {
              setBusy(true);
              await onConvert();
              setBusy(false);
            }}
            className={ui.light}
          >
            Convert to lead
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </form>
  );
}

function ImportDialog({
  onClose,
  onImport,
}: {
  onClose: () => void;
  onImport: (
    csv: string,
  ) => Promise<{ error: string } | { error?: undefined; added: number; skipped: string[] }>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ added: number; skipped: string[] } | null>(null);

  return (
    <Dialog title="Import from a spreadsheet" onClose={onClose}>
      {done ? (
        <>
          <p className="text-[0.95rem] text-slate-700">
            {done.added} added{done.skipped.length ? `, ${done.skipped.length} left out` : ""}.
          </p>
          {done.skipped.length ? (
            <ul className="max-h-48 overflow-y-auto rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
              {done.skipped.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={ui.dark}>
              Done
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-[0.95rem] text-slate-600">
            Save the sheet as CSV. The first line must name the columns: Company, Contact, Email,
            Phone, Source, Approach, Notes. Addresses already in the list are left out.
          </p>
          <Field label="CSV file">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setError("");
              }}
              className="text-[0.95rem] file:mr-3 file:h-11 file:rounded-full file:border file:border-slate-300 file:bg-white file:px-4 file:font-medium"
            />
          </Field>
          {error ? (
            <p role="alert" className="text-[0.95rem] text-red-700">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className={ui.light}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!file || busy}
              onClick={async () => {
                if (!file) return;
                setBusy(true);
                const result = await onImport(await file.text());
                setBusy(false);
                if (result.error !== undefined) setError(result.error);
                else setDone(result);
              }}
              className={ui.dark}
            >
              {busy ? "Importing…" : "Import"}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
