"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { SaveBar, useDraft, type SaveSection } from "@/components/admin/ProjectDraft";
import { callApi, DeleteButton, Field, ui, type useToast } from "@/components/admin/kit";
import type { CmsProject, MoneyCurrency, TreasurySettings } from "@/lib/cms-types";
import { finalizedOf, moneyIn, receivedInOwnCurrency, taka, type projectBooks } from "@/lib/finance";

export type MoneyProps = {
  project: CmsProject;
  books: ReturnType<typeof projectBooks>;
  rates: TreasurySettings;
  companies: string[];
  team: { id: string; name: string; active: boolean; defaultShare?: number }[];
  today: string;
  save: SaveSection;
  onProject: (project: CmsProject) => void;
  onDirty: (dirty: boolean) => void;
  toast: ReturnType<typeof useToast>;
};

const currencies: MoneyCurrency[] = ["USD", "BDT", "EUR"];

const contractOf = (project: CmsProject) => ({
  company: project.company ?? "",
  valueCurrency: project.valueCurrency ?? ("USD" as MoneyCurrency),
  finalizedValue: finalizedOf(project) ? String(finalizedOf(project)) : "",
  billing: project.billing ?? ("once" as const),
  monthlyValue: project.monthlyValue ? String(project.monthlyValue) : "",
  quotation: project.quotation,
  phases: (project.phases ?? []).map(({ id, name, value }) => ({ id, name, value: String(value) })),
});

export default function ProjectMoney({
  project,
  books,
  rates,
  companies,
  team,
  today,
  save,
  onProject,
  onDirty,
  toast,
}: MoneyProps) {
  const saved = contractOf(project);
  const { draft, setDraft, set, dirty } = useDraft(saved, onDirty);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const currency = project.valueCurrency ?? "USD";
  const contract = finalizedOf(project);
  const received = receivedInOwnCurrency(project, rates);
  const phaseTotal = draft.phases.reduce((sum, phase) => sum + (Number(phase.value) || 0), 0);

  async function ledger(body: object, done: string) {
    const result = await callApi<{ projects: CmsProject[] }>("/api/cms/ledger", "POST", body);
    if (result.error !== null) {
      toast.fail(result.error);
      return false;
    }
    const fresh = result.data.projects.find((item) => item.id === project.id);
    if (fresh) onProject(fresh);
    toast.ok(done);
    router.refresh();
    return true;
  }

  const tiles = [
    { label: "Contract", value: contract ? moneyIn(contract, currency) : "Not set" },
    { label: "Received", value: moneyIn(received, currency) },
    { label: "Still to come", value: moneyIn(Math.max(0, contract - received), currency) },
    {
      label: "Kept after costs and payouts",
      value: taka(books.profit),
      hint: `${taka(books.costs)} costs, ${taka(books.paidOut)} paid out`,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-3xl border border-slate-200 bg-white p-5">
            <dt className="text-sm text-slate-600">{tile.label}</dt>
            <dd className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
              {tile.value}
            </dd>
            {tile.hint ? <dd className="mt-0.5 text-sm text-slate-600">{tile.hint}</dd> : null}
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            const result = await save("money", {
              ...draft,
              phases: draft.phases.map((phase) => ({ ...phase, value: Number(phase.value) || 0 })),
            });
            if (result) setDraft(contractOf(result));
            setBusy(false);
          }}
          className="flex flex-col gap-5"
        >
          <section className={`${ui.card} flex flex-col gap-4`}>
            <h2 className={ui.heading}>Contract</h2>
            <Field label="Client company">
              <input
                list="companies"
                value={draft.company}
                onChange={(event) => set("company", event.target.value)}
                className={`${ui.input} h-11`}
              />
              <datalist id="companies">
                {companies.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
              <Field label="Contract value">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={draft.finalizedValue}
                  onChange={(event) => set("finalizedValue", event.target.value)}
                  className={`${ui.input} h-11`}
                />
              </Field>
              <Field label="Currency">
                <select
                  value={draft.valueCurrency}
                  onChange={(event) => set("valueCurrency", event.target.value as MoneyCurrency)}
                  className={`${ui.input} h-11`}
                >
                  {currencies.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Billing">
                <select
                  value={draft.billing}
                  onChange={(event) => set("billing", event.target.value as "once" | "retainer")}
                  className={`${ui.input} h-11`}
                >
                  <option value="once">One contract</option>
                  <option value="retainer">Monthly retainer</option>
                </select>
              </Field>
              {draft.billing === "retainer" ? (
                <Field label={`Each month (${draft.valueCurrency})`}>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={draft.monthlyValue}
                    onChange={(event) => set("monthlyValue", event.target.value)}
                    className={`${ui.input} h-11`}
                  />
                </Field>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <p className={ui.label}>Phases</p>
              {draft.phases.map((phase, index) => {
                const change = (patch: Partial<typeof phase>) =>
                  set(
                    "phases",
                    draft.phases.map((item, at) => (at === index ? { ...item, ...patch } : item)),
                  );
                return (
                  <div key={phase.id} className="flex gap-2">
                    <input
                      aria-label="Phase name"
                      placeholder="Phase name"
                      value={phase.name}
                      onChange={(event) => change({ name: event.target.value })}
                      className={`${ui.input} h-11`}
                    />
                    <input
                      aria-label="Phase value"
                      type="number"
                      min={0}
                      step="any"
                      placeholder="Value"
                      value={phase.value}
                      onChange={(event) => change({ value: event.target.value })}
                      className={`${ui.input} h-11 max-w-32`}
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${phase.name || "phase"}`}
                      onClick={() =>
                        set("phases", draft.phases.filter((item) => item.id !== phase.id))
                      }
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    set("phases", [
                      ...draft.phases,
                      { id: `phase_${crypto.randomUUID().slice(0, 8)}`, name: "", value: "" },
                    ])
                  }
                  className={ui.light}
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add phase
                </button>
                {draft.phases.length ? (
                  <p className="text-sm text-slate-600">
                    Phases add up to {moneyIn(phaseTotal, draft.valueCurrency)}
                    {phaseTotal !== (Number(draft.finalizedValue) || 0)
                      ? `, the contract is ${moneyIn(Number(draft.finalizedValue) || 0, draft.valueCurrency)}`
                      : ""}
                    .
                  </p>
                ) : null}
              </div>
            </div>

            <Field label="Quotation notes">
              <textarea
                rows={6}
                value={draft.quotation}
                onChange={(event) => set("quotation", event.target.value)}
                className={`${ui.input} py-2.5 leading-6`}
              />
            </Field>
          </section>
          <SaveBar dirty={dirty} busy={busy} onReset={() => setDraft(saved)} />
        </form>

        <div className="flex flex-col gap-5">
          <Receipts project={project} today={today} currency={currency} ledger={ledger} />
          <Shares project={project} team={team} ledger={ledger} />
        </div>
      </div>
    </div>
  );
}

type Ledger = (body: object, done: string) => Promise<boolean>;

function Receipts({
  project,
  today,
  currency,
  ledger,
}: {
  project: CmsProject;
  today: string;
  currency: MoneyCurrency;
  ledger: Ledger;
}) {
  const blank = { amount: "", currency, date: today, method: "", note: "" };
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const receipts = [...(project.receipts ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section className={`${ui.card} flex flex-col gap-4`}>
      <h2 className={ui.heading}>Money received</h2>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          const added = await ledger(
            {
              kind: "receipt",
              action: "add",
              projectId: project.id,
              ...draft,
              amount: Number(draft.amount),
            },
            "Receipt added.",
          );
          if (added) setDraft(blank);
          setBusy(false);
        }}
        className="grid gap-3 sm:grid-cols-2"
      >
        <Field label="Amount">
          <input
            required
            type="number"
            min="0.01"
            step="any"
            value={draft.amount}
            onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
            className={`${ui.input} h-11`}
          />
        </Field>
        <Field label="Currency">
          <select
            value={draft.currency}
            onChange={(event) =>
              setDraft({ ...draft, currency: event.target.value as MoneyCurrency })
            }
            className={`${ui.input} h-11`}
          >
            {currencies.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input
            required
            type="date"
            value={draft.date}
            onChange={(event) => setDraft({ ...draft, date: event.target.value })}
            className={`${ui.input} h-11`}
          />
        </Field>
        <Field label="Paid by">
          <input
            value={draft.method}
            onChange={(event) => setDraft({ ...draft, method: event.target.value })}
            placeholder="Bank transfer"
            className={`${ui.input} h-11`}
          />
        </Field>
        <Field label="Note" className="sm:col-span-2">
          <input
            value={draft.note}
            onChange={(event) => setDraft({ ...draft, note: event.target.value })}
            className={`${ui.input} h-11`}
          />
        </Field>
        <button
          type="submit"
          disabled={busy || !draft.amount}
          className={`${ui.dark} justify-self-start`}
        >
          {busy ? "Adding…" : "Add receipt"}
        </button>
      </form>
      {receipts.length ? (
        <ul className="flex flex-col">
          {receipts.map((receipt) => (
            <li
              key={receipt.id}
              className="flex flex-wrap items-center justify-between gap-x-4 border-t border-slate-100 py-2"
            >
              <div className="text-[0.95rem]">
                <p className="font-medium tabular-nums text-ink">
                  {moneyIn(receipt.amount, receipt.currency)}
                </p>
                <p className="text-sm text-slate-600">
                  {[receipt.date, receipt.method, receipt.note].filter(Boolean).join(" · ")}
                </p>
              </div>
              <DeleteButton
                label="Delete"
                question="Delete this receipt?"
                onDelete={async () => {
                  await ledger(
                    { kind: "receipt", action: "delete", projectId: project.id, id: receipt.id },
                    "Receipt deleted.",
                  );
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.95rem] text-slate-600">Nothing received yet.</p>
      )}
    </section>
  );
}

function Shares({
  project,
  team,
  ledger,
}: {
  project: CmsProject;
  team: MoneyProps["team"];
  ledger: Ledger;
}) {
  const shares = project.shares ?? [];
  const free = team.filter(
    (member) => member.active && !shares.some((share) => share.memberId === member.id),
  );
  const [memberId, setMemberId] = useState("");
  const [percent, setPercent] = useState("");
  const [busy, setBusy] = useState(false);
  const total = shares.reduce((sum, share) => sum + share.percent, 0);

  const setShare = (id: string, value: number, done: string) =>
    ledger(
      { kind: "share", action: "set", projectId: project.id, memberId: id, percent: value },
      done,
    );

  return (
    <section className={`${ui.card} flex flex-col gap-4`}>
      <div>
        <h2 className={ui.heading}>People and shares</h2>
        <p className="mt-1 text-[0.95rem] text-slate-600">
          People added here see the project in their own dashboard. The share is their part of the
          money received. Record payouts in{" "}
          <Link href="/admin/business" className="font-medium text-brand underline underline-offset-2">
            Treasury
          </Link>
          .
        </p>
      </div>
      {shares.length ? (
        <ul className="flex flex-col">
          {shares.map((share) => {
            const name = team.find((member) => member.id === share.memberId)?.name ?? "Former teammate";
            return (
              <li
                key={share.memberId}
                className="flex items-center gap-3 border-b border-slate-100 py-1.5 text-[0.95rem]"
              >
                <span className="mr-auto font-medium text-ink">{name}</span>
                <label className="flex items-center gap-1.5 text-slate-600">
                  <span className="sr-only">Share for {name}</span>
                  <input
                    key={share.percent}
                    type="number"
                    min={0.01}
                    max={100}
                    step="any"
                    defaultValue={share.percent}
                    onBlur={(event) => {
                      const value = Number(event.target.value);
                      if (value > 0 && value <= 100) {
                        if (value !== share.percent) {
                          void setShare(share.memberId, value, `${name} now has ${value}%.`);
                        }
                      } else event.target.value = String(share.percent);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.currentTarget.blur();
                    }}
                    className={`${ui.input} h-11 w-24 text-right`}
                  />
                  %
                </label>
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  onClick={() => void setShare(share.memberId, 0, `${name} removed from the project.`)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-red-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-[0.95rem] text-slate-600">Nobody is on this project yet.</p>
      )}
      {total > 100 ? (
        <p role="alert" className="text-[0.95rem] font-medium text-red-700">
          The shares add up to {total}%, more than was received.
        </p>
      ) : null}
      {free.length ? (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            const name = team.find((member) => member.id === memberId)?.name ?? "Teammate";
            if (await setShare(memberId, Number(percent), `${name} added.`)) {
              setMemberId("");
              setPercent("");
            }
            setBusy(false);
          }}
          className="grid items-end gap-3 sm:grid-cols-[1fr_6rem_auto]"
        >
          <Field label="Add a person">
            <select
              required
              value={memberId}
              onChange={(event) => {
                setMemberId(event.target.value);
                const usual = team.find((member) => member.id === event.target.value)?.defaultShare;
                if (usual) setPercent(String(usual));
              }}
              className={`${ui.input} h-11`}
            >
              <option value="">Choose</option>
              {free.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Share %">
            <input
              required
              type="number"
              min={0.01}
              max={100}
              step="any"
              value={percent}
              onChange={(event) => setPercent(event.target.value)}
              className={`${ui.input} h-11`}
            />
          </Field>
          <button type="submit" disabled={busy || !memberId || !percent} className={ui.light}>
            Add
          </button>
        </form>
      ) : null}
    </section>
  );
}
