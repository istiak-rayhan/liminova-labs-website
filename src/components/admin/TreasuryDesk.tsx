"use client";

import { Fragment, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import CompanyPicker from "@/components/admin/CompanyPicker";
import type {
  CmsInvestment,
  CmsOverhead,
  CmsPayout,
  CmsProject,
  MoneyCurrency,
  OverheadCategory,
  PublicTeamMember,
  TreasurySettings,
} from "@/lib/cms-types";
import { cleanCompany, companyNames, dueToTeam, memberDueBdt, projectBooks, taka, toBdt, monthLabel, monthsBack, monthsBetween, monthSeries, todayInDhaka, treasuryPicture } from "@/lib/finance";
import BarList from "@/components/admin/BarList";
import ColumnChart from "@/components/admin/ColumnChart";
import ExportCsv from "@/components/admin/ExportCsv";

const currencies: MoneyCurrency[] = ["BDT", "USD", "EUR"];
const methods = ["Bank", "Wise", "Payoneer", "bKash", "Cash", "Other"];
const categories: OverheadCategory[] = ["Software", "Hosting", "Workspace", "Marketing", "Other"];
const tabs = ["Snapshot", "Projects", "Collections", "Payouts", "Costs", "Rules"] as const;

type Tab = (typeof tabs)[number];

export default function TreasuryDesk({
  initialProjects,
  initialTeam,
  initialOverhead,
  initialInvestments,
  initialPayouts,
  initialSettings,
  today,
}: {
  initialProjects: CmsProject[];
  initialTeam: PublicTeamMember[];
  initialOverhead: CmsOverhead[];
  initialInvestments: CmsInvestment[];
  initialPayouts: CmsPayout[];
  initialSettings: TreasurySettings;
  today: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("Snapshot");
  const [projects, setProjects] = useState(initialProjects);
  const [team, setTeam] = useState(initialTeam);
  const [overhead, setOverhead] = useState(initialOverhead);
  const [investments, setInvestments] = useState(initialInvestments);
  const [payouts, setPayouts] = useState(initialPayouts);
  const [settings, setSettings] = useState(initialSettings);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [projectId, setProjectId] = useState(initialProjects[0]?.id ?? "");
  const [addedCompanies, setAddedCompanies] = useState<string[]>([]);

  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const picture = useMemo(
    () => treasuryPicture({ projects, payouts, investments, overhead, treasury: settings }, month),
    [projects, payouts, investments, overhead, settings, month],
  );
  const months = useMemo(() => {
    const dates = [
      ...projects.flatMap((project) => (project.receipts ?? []).map((item) => item.date)),
      ...payouts.map((item) => item.date),
      ...overhead.map((item) => item.date),
      ...investments.map((item) => item.date),
    ].filter((date) => /^\d{4}-\d{2}/.test(date));
    const first = dates.length ? dates.reduce((a, b) => (a < b ? a : b)).slice(0, 7) : thisMonth;
    return monthsBetween(first < thisMonth ? first : thisMonth, thisMonth).reverse();
  }, [projects, payouts, overhead, investments, thisMonth]);
  const collected = useMemo(
    () =>
      projects.flatMap((project) =>
        (project.receipts ?? []).map((item) => ({
          date: item.date,
          value: toBdt(item.amount, item.currency, settings),
        })),
      ),
    [projects, settings],
  );
  const monthText = month === thisMonth ? "this month" : `in ${monthLabel(month)}`;
  const companies = useMemo(
    () => companyNames([...projects.map((project) => ({ company: project.company })), ...addedCompanies.map((company) => ({ company }))]),
    [projects, addedCompanies],
  );
  const due = useMemo(
    () => dueToTeam(projects, team.map((person) => person.id), payouts, settings),
    [projects, team, payouts, settings],
  );
  const selected = projects.find((project) => project.id === projectId) ?? projects[0];

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/cms/ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        projects?: CmsProject[];
        team?: PublicTeamMember[];
        overhead?: CmsOverhead[];
        investments?: CmsInvestment[];
        payouts?: CmsPayout[];
        treasury?: TreasurySettings;
      };
      if (!response.ok) {
        setError(payload.error ?? "Could not save.");
        return false;
      }
      if (payload.projects) setProjects(payload.projects);
      if (payload.team) setTeam(payload.team);
      if (payload.overhead) setOverhead(payload.overhead);
      if (payload.investments) setInvestments(payload.investments);
      if (payload.payouts) setPayouts(payload.payouts);
      if (payload.treasury) setSettings(payload.treasury);
      router.refresh();
      return true;
    } catch {
      setError("Network error. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const provisionTotal =
    picture.rates.taxPercent +
    picture.rates.marketingPercent +
    picture.rates.founderPercent +
    picture.rates.reservePercent;

  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
              tab === item ? "bg-ink text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"
            }`}
          >
            {item}
          </button>
        ))}
      </div>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      {tab === "Snapshot" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2.5 text-[0.95rem] font-medium text-ink">
              Month
              <select
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                className="h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-ink outline-none focus:border-brand focus:ring-4 focus:ring-emerald-100"
              >
                {months.map((item) => (
                  <option key={item} value={item}>
                    {monthLabel(item)}
                  </option>
                ))}
              </select>
            </label>
            {months.includes(monthsBack(month, 1)) ? (
              <p className="text-[0.95rem] text-slate-600">
                {monthLabel(monthsBack(month, 1))}:{" "}
                {taka(
                  collected
                    .filter((item) => item.date.startsWith(monthsBack(month, 1)))
                    .reduce((sum, item) => sum + item.value, 0),
                )}{" "}
                collected
              </p>
            ) : null}
            <span className="ml-auto">
              <ExportCsv
                name={`treasury-${month}.csv`}
                rows={[
                  ["Treasury", monthLabel(month)],
                  ["Collected (BDT)", Math.round(picture.gross)],
                  ["Tax set aside (BDT)", Math.round(picture.tax)],
                  ["Marketing set aside (BDT)", Math.round(picture.marketing)],
                  ["Founder set aside (BDT)", Math.round(picture.founder)],
                  ["Internal reserve (BDT)", Math.round(picture.reserve)],
                  ["Monthly overhead (BDT)", Math.round(picture.overhead)],
                  ["Direct costs (BDT)", Math.round(picture.direct)],
                  ["Payouts (BDT)", Math.round(picture.payouts)],
                  ["Net retained (BDT)", Math.round(picture.net)],
                ]}
              />
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Card label={`Collected ${monthText}`} value={taka(picture.gross)} hint="Receipts by their date" />
            <Card label="Active retainers" value={taka(picture.mrr)} hint={`${picture.retainers} running now, value each month`} />
            <Card label="Monthly overhead" value={taka(picture.overhead)} hint="Active recurring costs" />
            <Card label="Net retained" value={taka(picture.net)} hint="Collected, after reserves, costs, and payouts" />
            <Card label="Due payment" value={taka(due.left)} hint="Still owed to the team, across every project" />
          </div>
          <ColumnChart title="Collected by month" hint="In taka, up to the last 12 months" points={monthSeries(collected, thisMonth)} unit="taka" />
          <div className="grid gap-4 lg:grid-cols-2">
            <BarList
              title="Where the collected money goes"
              hint="Reserves are a percent of what you collected. Costs and payouts are what you logged."
              rows={[
                { label: "Tax set aside", value: picture.tax, display: taka(picture.tax), bar: "bg-brand" },
                { label: "Marketing set aside", value: picture.marketing, display: taka(picture.marketing), bar: "bg-brand" },
                { label: "Founder set aside", value: picture.founder, display: taka(picture.founder), bar: "bg-brand" },
                { label: "Internal reserve", value: picture.reserve, display: taka(picture.reserve), bar: "bg-brand" },
                { label: "Overhead", value: picture.overhead, display: taka(picture.overhead), bar: "bg-brand" },
                { label: "Direct costs", value: picture.direct, display: taka(picture.direct), bar: "bg-brand" },
                { label: "Payouts", value: picture.payouts, display: taka(picture.payouts), bar: "bg-brand" },
                { label: "Net retained", value: Math.max(0, picture.net), display: taka(picture.net), bar: "bg-brand" },
              ]}
            />
            <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
              <h2 className="font-display text-lg font-semibold text-slate-950">If {month === thisMonth ? "this month" : monthLabel(month)} repeats</h2>
              <p className="mt-1 text-sm text-slate-500">
                Not a forecast. The same collection, the same monthly overhead, and the same reserves, for three months.
                One-time costs and payouts from that month are not copied forward.
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                {[1, 2, 3].map((month) => {
                  const retained = picture.gross - picture.tax - picture.marketing - picture.founder - picture.reserve - picture.overhead;
                  return (
                    <li key={month} className="flex items-center justify-between gap-3">
                      <span className="text-slate-600">Month {month}</span>
                      <span className="font-semibold text-slate-950">{taka(retained * month)} cumulative</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-sm text-slate-600">
                {picture.retainers > 0
                  ? `Retainers cover ${taka(picture.mrr)} a month before reserves. Monthly overhead is ${taka(picture.overhead)}.`
                  : "Add a project as a retainer to see monthly recurring revenue."}
              </p>
              {provisionTotal > 100 ? (
                <p className="mt-3 text-sm text-red-700">The reserve percents add up to more than 100. Net retained will stay negative until you lower them in Rules.</p>
              ) : null}
            </section>
          </div>
        </div>
      ) : null}

      {tab === "Projects" && selected ? (
        <ProjectBooks
          project={selected}
          projects={projects}
          team={team}
          payouts={payouts}
          overhead={overhead}
          settings={settings}
          companies={companies}
          busy={busy}
          onSelect={setProjectId}
          onAddCompany={(name) => setAddedCompanies((current) => companyNames([...current.map((company) => ({ company })), { company: name }]))}
          onSave={(body) => send(body)}
        />
      ) : null}
      {tab === "Projects" && !selected ? <p className="text-sm text-slate-500">Add a project first, then its contract can live here.</p> : null}

      {tab === "Collections" ? (
        <Collections
          projects={projects}
          settings={settings}
          companies={companies}
          busy={busy}
          onSave={(body) => send(body)}
        />
      ) : null}

      {tab === "Payouts" ? (
        <Payouts
          projects={projects}
          team={team}
          payouts={payouts}
          settings={settings}
          busy={busy}
          onSave={(body) => send(body)}
        />
      ) : null}

      {tab === "Costs" ? (
        <Costs
          projects={projects}
          overhead={overhead}
          investments={investments}
          settings={settings}
          busy={busy}
          onSave={(body) => send(body)}
        />
      ) : null}

      {tab === "Rules" ? (
        <Rules settings={settings} busy={busy} onSave={(next) => send({ kind: "settings", action: "save", settings: next })} />
      ) : null}
    </div>
  );
}

function ProjectCompany({
  company,
  companies,
  onAdd,
}: {
  company: string;
  companies: string[];
  onAdd: (name: string) => void;
}) {
  const [value, setValue] = useState(company);
  return <CompanyPicker value={value} companies={companies} onChange={setValue} onAdd={onAdd} />;
}

function Card({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl bg-white px-5 py-4 ring-1 ring-slate-200/80">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold text-slate-950">{value}</p>
      <p className="mt-1 text-sm text-slate-600">{hint}</p>
    </div>
  );
}

function ProjectBooks({
  project,
  projects,
  team,
  payouts,
  overhead,
  settings,
  companies,
  busy,
  onSelect,
  onAddCompany,
  onSave,
}: {
  project: CmsProject;
  projects: CmsProject[];
  team: PublicTeamMember[];
  payouts: CmsPayout[];
  overhead: CmsOverhead[];
  settings: TreasurySettings;
  companies: string[];
  busy: boolean;
  onSelect: (id: string) => void;
  onAddCompany: (name: string) => void;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const books = projectBooks(project, payouts, overhead, settings);
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-3xl bg-white ring-1 ring-slate-200/80">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              {["Project", "Billing", "Contract", "Collected", "Costs", "Payouts", "Margin"].map((heading) => (
                <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {projects.map((item) => {
              const row = projectBooks(item, payouts, overhead, settings);
              return (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => onSelect(item.id)} className="text-left font-medium text-emerald-800">
                      {item.title}
                    </button>
                    <p className="text-sm text-slate-600">{item.company || item.status}</p>
                  </td>
                  <td className="px-4 py-3">{item.billing === "retainer" ? "Retainer" : "One time"}</td>
                  <td className="px-4 py-3">{taka(row.contract)}</td>
                  <td className="px-4 py-3">{taka(row.collected)}</td>
                  <td className="px-4 py-3">{taka(row.costs)}</td>
                  <td className="px-4 py-3">{taka(row.paidOut)}</td>
                  <td className="px-4 py-3">{row.collected > 0 ? `${Math.round(row.margin * 100)}%` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <form
        key={project.updatedAt}
        className="grid gap-3 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          void onSave({
            kind: "commercial",
            action: "save",
            projectId: project.id,
            company: String(data.get("company") ?? ""),
            billing: String(data.get("billing") ?? "once"),
            valueCurrency: String(data.get("currency") ?? "USD"),
            finalizedValue: Number(data.get("contract") ?? 0),
            monthlyValue: Number(data.get("monthly") ?? 0),
            completion: Number(data.get("completion") ?? 0),
          });
        }}
      >
        <h2 className="font-display text-lg font-semibold text-slate-950 sm:col-span-2">{project.title}</h2>
        <ProjectCompany
          key={`${project.id}-${project.updatedAt}`}
          company={project.company ?? ""}
          companies={companies}
          onAdd={onAddCompany}
        />
        <label className="text-sm text-slate-600">
          Billing
          <select name="billing" defaultValue={project.billing ?? "once"} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900">
            <option value="once">One time</option>
            <option value="retainer">Monthly retainer</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          Currency
          <select name="currency" defaultValue={project.valueCurrency ?? "USD"} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900">
            {currencies.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-600">
          Contract value
          <input name="contract" type="number" min="0" step="0.01" defaultValue={project.finalizedValue ?? project.dealValue ?? 0} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900" />
        </label>
        <label className="text-sm text-slate-600">
          Monthly retainer
          <input name="monthly" type="number" min="0" step="0.01" defaultValue={project.monthlyValue ?? 0} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900" />
        </label>
        <label className="text-sm text-slate-600">
          Completion %
          <input name="completion" type="number" min="0" max="100" step="1" defaultValue={project.completion ?? 0} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900" />
        </label>
        <p className="text-sm text-slate-500 sm:col-span-2">
          Collected {taka(books.collected)} · still a contract of {taka(books.contract)} · margin {books.collected > 0 ? `${Math.round(books.margin * 100)}%` : "starts once money arrives"}
        </p>
        <button type="submit" disabled={busy} className="w-fit inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">
          Save project books
        </button>
      </form>
      <div className="space-y-2 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
        <p className="text-sm font-semibold text-slate-900">Share of what is collected</p>
        {team.map((person) => {
          const share = project.shares?.find((item) => item.memberId === person.id)?.percent ?? 0;
          return (
            <form
              key={`${project.id}-${person.id}-${share}`}
              className="flex flex-wrap items-center gap-2 text-sm"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                void onSave({ kind: "share", action: "set", projectId: project.id, memberId: person.id, percent: Number(data.get("percent") ?? 0) });
              }}
            >
              <span className="w-40 text-slate-700">{person.name}</span>
              <input name="percent" type="number" min="0" max="100" step="0.1" defaultValue={share} className="w-24 rounded-xl border border-slate-200 px-3 py-1.5" />
              <span className="text-slate-500">%</span>
              <button type="submit" disabled={busy} className="font-semibold text-emerald-700">Save</button>
            </form>
          );
        })}
      </div>
    </div>
  );
}

function Collections({
  projects,
  settings,
  companies,
  busy,
  onSave,
}: {
  projects: CmsProject[];
  settings: TreasurySettings;
  companies: string[];
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [company, setCompany] = useState("");
  const rows = projects
    .flatMap((project) =>
      (project.receipts ?? []).map((receipt) => ({
        ...receipt,
        projectId: project.id,
        title: project.title,
        company: cleanCompany(project.company),
      })),
    )
    .filter((row) => !company || row.company.toLowerCase() === company.toLowerCase())
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  const total = rows.reduce((sum, row) => sum + toBdt(row.amount, row.currency, settings), 0);
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <form
        className="space-y-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200/80"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const ok = await onSave({
            kind: "receipt",
            action: "add",
            projectId: String(data.get("projectId") ?? ""),
            date: String(data.get("date") ?? ""),
            method: String(data.get("method") ?? ""),
            currency: String(data.get("currency") ?? "USD"),
            amount: Number(data.get("amount") ?? 0),
            note: String(data.get("note") ?? ""),
          });
          if (ok) form.reset();
        }}
      >
        <h2 className="font-display text-lg font-semibold text-slate-950">Log a collection</h2>
        <Select name="projectId" label="Project" options={projects.map((project) => ({ value: project.id, label: project.title }))} />
        <Text name="date" label="Date" type="date" />
        <Select name="method" label="Method" options={methods.map((item) => ({ value: item, label: item }))} />
        <Select name="currency" label="Currency" options={currencies.map((item) => ({ value: item, label: item }))} />
        <Text name="amount" label="Amount" type="number" />
        <Text name="note" label="Note" />
        <button type="submit" disabled={busy} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">Add collection</button>
      </form>
      <div className="space-y-4">
        <section className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/80">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-600">Total income</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-950">{taka(total)}</p>
              <p className="mt-1 text-sm text-slate-500">{company || "All companies"}</p>
            </div>
            <label className="text-sm text-slate-600">
              Company
              <select
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                className="mt-1 block w-56 rounded-xl border border-slate-200 px-3 py-2 text-slate-900"
              >
                <option value="">All companies</option>
                {companies.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
        </section>
        <ColumnChart
          title="Collected by month"
          points={monthSeries(rows.map((row) => ({ date: row.date, value: toBdt(row.amount, row.currency, settings) })), todayInDhaka().slice(0, 7))}
          unit="taka"
          action={
            <ExportCsv
              name="collections.csv"
              rows={[
                ["Date", "Project", "Company", "Method", "Amount", "Currency", "In taka", "Note"],
                ...rows.map((row) => [row.date, row.title, row.company, row.method ?? "", row.amount, row.currency ?? "USD", Math.round(toBdt(row.amount, row.currency, settings)), row.note]),
              ]}
            />
          }
        />
        <div className="overflow-x-auto rounded-3xl bg-white ring-1 ring-slate-200/80">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                {["Date", "Project", "Method", "Amount", "In taka", ""].map((heading) => (
                  <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-6 text-slate-500">No collections yet.</td></tr>
              ) : rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">{row.date}</td>
                  <td className="px-4 py-3">
                    {row.title}
                    <p className="text-sm text-slate-600">{row.company || "No company"}</p>
                  </td>
                  <td className="px-4 py-3">{row.method || "—"}</td>
                  <td className="px-4 py-3">{row.amount} {row.currency ?? "USD"}</td>
                  <td className="px-4 py-3">{taka(toBdt(row.amount, row.currency, settings))}</td>
                  <td className="px-4 py-3">
                    <Remove busy={busy} onRemove={() => onSave({ kind: "receipt", action: "delete", projectId: row.projectId, id: row.id })} />
                  </td>
                </tr>
              ))}
            </tbody>
            {rows.length > 0 ? (
              <tfoot>
                <tr className="border-t border-slate-200 font-semibold text-slate-950">
                  <td className="px-4 py-3" colSpan={4}>Total income</td>
                  <td className="px-4 py-3">{taka(total)}</td>
                  <td />
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </div>
    </div>
  );
}

function Payouts({
  projects,
  team,
  payouts,
  settings,
  busy,
  onSave,
}: {
  projects: CmsProject[];
  team: PublicTeamMember[];
  payouts: CmsPayout[];
  settings: TreasurySettings;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [personId, setPersonId] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = [...payouts]
    .map((payout) => ({
      ...payout,
      person: team.find((item) => item.id === payout.memberId)?.name ?? "Person",
      project: projects.find((item) => item.id === payout.projectId)?.title ?? "Project",
      taka: toBdt(payout.amount, payout.currency, settings),
    }))
    .filter((row) => !personId || row.memberId === personId)
    .sort((a, b) => b.date.localeCompare(a.date) || a.person.localeCompare(b.person));
  const total = rows.reduce((sum, row) => sum + row.taka, 0);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {team.map((person) => {
          const due = projects.reduce(
            (sum, project) => {
              const row = memberDueBdt(project, person.id, payouts, settings);
              return { owed: sum.owed + row.owed, paid: sum.paid + row.paid };
            },
            { owed: 0, paid: 0 },
          );
          const lines = projects
            .map((project) => ({ project, ...memberDueBdt(project, person.id, payouts, settings) }))
            .filter((row) => row.percent > 0 || row.paid > 0);
          return (
            <div key={person.id} className="rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200/80">
              <p className="font-medium text-slate-950">{person.name}</p>
              <p className="text-sm text-slate-500">Payable {taka(due.owed)} · paid {taka(due.paid)} · left {taka(Math.max(0, due.owed - due.paid))}</p>
              {lines.length > 0 ? (
                <ul className="mt-2 space-y-1 text-sm">
                  {lines.map((row) => (
                    <li key={row.project.id} className="text-slate-600">
                      <span className="font-medium text-slate-800">{row.project.title}</span>
                      {" · "}payable {taka(row.owed)} · paid {taka(row.paid)} · left {taka(row.remaining)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">No project share yet.</p>
              )}
              <form
                className="mt-2 flex items-center gap-2 text-sm"
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  void onSave({ kind: "member", action: "share", memberId: person.id, percent: Number(data.get("percent") ?? 0) });
                }}
              >
                <span className="text-slate-500">Default share</span>
                <input name="percent" type="number" min="0" max="100" step="0.1" defaultValue={person.defaultShare ?? 0} className="w-20 rounded-xl border border-slate-200 px-2 py-1" />
                <button type="submit" disabled={busy} className="font-semibold text-emerald-700">Save</button>
              </form>
            </div>
          );
        })}
      </div>
      <form
        className="grid gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200/80 sm:grid-cols-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const ok = await onSave({
            kind: "payout",
            action: "add",
            projectId: String(data.get("projectId") ?? ""),
            memberId: String(data.get("memberId") ?? ""),
            date: String(data.get("date") ?? ""),
            method: String(data.get("method") ?? ""),
            currency: String(data.get("currency") ?? "BDT"),
            amount: Number(data.get("amount") ?? 0),
            note: String(data.get("note") ?? ""),
          });
          if (ok) form.reset();
        }}
      >
        <h2 className="font-display text-lg font-semibold text-slate-950 sm:col-span-3">Pay a share</h2>
        <Select name="memberId" label="Person" options={team.map((person) => ({ value: person.id, label: person.name }))} />
        <Select name="projectId" label="Project" options={projects.map((project) => ({ value: project.id, label: project.title }))} />
        <Text name="date" label="Date" type="date" />
        <Select name="method" label="Method" options={methods.map((item) => ({ value: item, label: item }))} />
        <Select name="currency" label="Currency" options={currencies.map((item) => ({ value: item, label: item }))} />
        <Text name="amount" label="Amount" type="number" />
        <Text name="note" label="Note" />
        <button type="submit" disabled={busy} className="w-fit inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">Add payout</button>
      </form>
      <section className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/80">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-600">Total payouts</p>
            <p className="mt-1 font-display text-3xl font-bold text-slate-950">{taka(total)}</p>
            <p className="mt-1 text-sm text-slate-500">{personId ? team.find((item) => item.id === personId)?.name : "All people"}</p>
          </div>
          <label className="text-sm text-slate-600">
            Person
            <select value={personId} onChange={(event) => setPersonId(event.target.value)} className="mt-1 block w-56 rounded-xl border border-slate-200 px-3 py-2 text-slate-900">
              <option value="">All people</option>
              {team.map((person) => (
                <option key={person.id} value={person.id}>{person.name}</option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <ColumnChart
        title="Paid out by month"
        points={monthSeries(rows.map((row) => ({ date: row.date, value: row.taka })), todayInDhaka().slice(0, 7))}
        unit="taka"
        action={<ExportCsv name="payouts.csv" rows={[["Date", "Person", "Project", "Method", "Amount", "Currency", "In taka", "Note"], ...rows.map((row) => [row.date, row.person, row.project, row.method ?? "", row.amount, row.currency ?? "USD", Math.round(row.taka), row.note])]} />}
      />
      <div className="overflow-x-auto rounded-3xl bg-white ring-1 ring-slate-200/80">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              {["Date", "Person", "Project", "Method", "Amount", "In taka", ""].map((heading) => (
                <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-6 text-slate-500">No payouts yet.</td></tr>
            ) : rows.map((row) => (
              <Fragment key={row.id}>
                <tr className="border-t border-slate-100">
                  <td className="px-4 py-3">{row.date}</td>
                  <td className="px-4 py-3">{row.person}</td>
                  <td className="px-4 py-3">{row.project}</td>
                  <td className="px-4 py-3">{row.method || "—"}</td>
                  <td className="px-4 py-3">{row.amount} {row.currency ?? "USD"}</td>
                  <td className="px-4 py-3">{taka(row.taka)}</td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => setOpenId(openId === row.id ? null : row.id)} className="font-semibold text-emerald-700">
                      {openId === row.id ? "Hide" : "Details"}
                    </button>
                  </td>
                </tr>
                {openId === row.id ? (
                  <tr className="border-t border-slate-100 bg-slate-50">
                    <td colSpan={7} className="px-4 py-4">
                      <form
                        className="grid gap-3 sm:grid-cols-3"
                        onSubmit={async (event) => {
                          event.preventDefault();
                          const data = new FormData(event.currentTarget);
                          const ok = await onSave({
                            kind: "payout",
                            action: "update",
                            id: row.id,
                            projectId: String(data.get("projectId") ?? ""),
                            memberId: String(data.get("memberId") ?? ""),
                            date: String(data.get("date") ?? ""),
                            method: String(data.get("method") ?? ""),
                            currency: String(data.get("currency") ?? "BDT"),
                            amount: Number(data.get("amount") ?? 0),
                            note: String(data.get("note") ?? ""),
                          });
                          if (ok) setOpenId(null);
                        }}
                      >
                        <Select name="memberId" label="Person" options={team.map((person) => ({ value: person.id, label: person.name }))} defaultValue={row.memberId} />
                        <Select name="projectId" label="Project" options={projects.map((project) => ({ value: project.id, label: project.title }))} defaultValue={row.projectId} />
                        <Text name="date" label="Date" type="date" defaultValue={row.date} />
                        <Select name="method" label="Method" options={methods.map((item) => ({ value: item, label: item }))} defaultValue={row.method || "Bank"} />
                        <Select name="currency" label="Currency" options={currencies.map((item) => ({ value: item, label: item }))} defaultValue={row.currency ?? "BDT"} />
                        <Text name="amount" label="Amount" type="number" defaultValue={String(row.amount)} />
                        <Text name="note" label="Note" defaultValue={row.note} />
                        <div className="flex items-center gap-4">
                          <button type="submit" disabled={busy} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">Save</button>
                          <Remove busy={busy} onRemove={() => onSave({ kind: "payout", action: "delete", id: row.id })} />
                        </div>
                      </form>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
          {rows.length > 0 ? (
            <tfoot>
              <tr className="border-t border-slate-200 font-semibold text-slate-950">
                <td className="px-4 py-3" colSpan={5}>Total payouts</td>
                <td className="px-4 py-3">{taka(total)}</td>
                <td />
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
  );
}

function Costs({
  projects,
  overhead,
  investments,
  settings,
  busy,
  onSave,
}: {
  projects: CmsProject[];
  overhead: CmsOverhead[];
  investments: CmsInvestment[];
  settings: TreasurySettings;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [projectFilter, setProjectFilter] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const monthly = overhead.filter((item) => item.cycle === "monthly" && item.active).reduce((sum, item) => sum + toBdt(item.amount, item.currency, settings), 0);
  const rows = [
    ...overhead.map((item) => ({
      id: item.id,
      kind: "overhead" as const,
      date: item.date,
      name: item.name,
      detail: `${item.category} · ${item.cycle === "monthly" ? "Monthly" : "One time"}${item.active ? "" : " · paused"}`,
      projectId: item.projectId,
      project: projects.find((project) => project.id === item.projectId)?.title ?? "Shared",
      amountLabel: `${item.amount} ${item.currency}`,
      taka: toBdt(item.amount, item.currency, settings),
      item,
    })),
    ...investments.map((item) => ({
      id: item.id,
      kind: "investment" as const,
      date: item.date,
      name: item.section,
      detail: "Earlier spend",
      projectId: "",
      project: "Shared",
      amountLabel: `${item.amount} USD`,
      taka: toBdt(item.amount, "USD", settings),
      item,
    })),
  ]
    .filter((row) => !projectFilter || (projectFilter === "shared" ? !row.projectId : row.projectId === projectFilter))
    .sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  const total = rows.reduce((sum, row) => sum + row.taka, 0);
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Active monthly overhead is {taka(monthly)}. A one-time cost counts in the month of its date.</p>
      <form
        className="grid gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200/80 sm:grid-cols-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const ok = await onSave({
            kind: "overhead",
            action: "add",
            name: String(data.get("name") ?? ""),
            category: String(data.get("category") ?? "Other"),
            cycle: String(data.get("cycle") ?? "monthly"),
            currency: String(data.get("currency") ?? "USD"),
            amount: Number(data.get("amount") ?? 0),
            date: String(data.get("date") ?? ""),
            projectId: String(data.get("projectId") ?? ""),
            note: String(data.get("note") ?? ""),
            active: true,
          });
          if (ok) form.reset();
        }}
      >
        <h2 className="font-display text-lg font-semibold text-slate-950 sm:col-span-3">Add a cost</h2>
        <Text name="name" label="Name" />
        <Select name="category" label="Category" options={categories.map((item) => ({ value: item, label: item }))} />
        <Select name="cycle" label="Cycle" options={[{ value: "monthly", label: "Monthly" }, { value: "once", label: "One time" }]} />
        <Select name="currency" label="Currency" options={currencies.map((item) => ({ value: item, label: item }))} />
        <Text name="amount" label="Amount" type="number" />
        <Text name="date" label="Date" type="date" />
        <Select name="projectId" label="Project" options={[{ value: "", label: "Shared" }, ...projects.map((project) => ({ value: project.id, label: project.title }))]} />
        <Text name="note" label="Note" />
        <button type="submit" disabled={busy} className="w-fit inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">Add cost</button>
      </form>
      <section className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/80">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-600">Total costs</p>
            <p className="mt-1 font-display text-3xl font-bold text-slate-950">{taka(total)}</p>
            <p className="mt-1 text-sm text-slate-500">Each logged cost once, in taka. A monthly cost is its rate.</p>
          </div>
          <label className="text-sm text-slate-600">
            Project
            <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} className="mt-1 block w-56 rounded-xl border border-slate-200 px-3 py-2 text-slate-900">
              <option value="">All projects</option>
              <option value="shared">Shared</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.title}</option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <ColumnChart
        title="Costs by month"
        points={monthSeries(rows.map((row) => ({ date: row.date, value: row.taka })), todayInDhaka().slice(0, 7))}
        unit="taka"
        action={<ExportCsv name="costs.csv" rows={[["Date", "Name", "Detail", "Project", "Amount", "In taka"], ...rows.map((row) => [row.date, row.name, row.detail, row.project, row.amountLabel, Math.round(row.taka)])]} />}
      />
      <div className="overflow-x-auto rounded-3xl bg-white ring-1 ring-slate-200/80">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              {["Date", "Name", "Detail", "Project", "Amount", "In taka", ""].map((heading) => (
                <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-6 text-slate-500">No costs yet.</td></tr>
            ) : rows.map((row) => (
              <Fragment key={row.id}>
                <tr className="border-t border-slate-100">
                  <td className="px-4 py-3">{row.date}</td>
                  <td className="px-4 py-3">{row.name}</td>
                  <td className="px-4 py-3">{row.detail}</td>
                  <td className="px-4 py-3">{row.project}</td>
                  <td className="px-4 py-3">{row.amountLabel}</td>
                  <td className="px-4 py-3">{taka(row.taka)}</td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => setOpenId(openId === row.id ? null : row.id)} className="font-semibold text-emerald-700">
                      {openId === row.id ? "Hide" : "Details"}
                    </button>
                  </td>
                </tr>
                {openId === row.id ? (
                  <tr className="border-t border-slate-100 bg-slate-50">
                    <td colSpan={7} className="px-4 py-4">
                      {row.kind === "overhead" ? (
                        <form
                          className="grid gap-3 sm:grid-cols-3"
                          onSubmit={async (event) => {
                            event.preventDefault();
                            const data = new FormData(event.currentTarget);
                            const ok = await onSave({
                              kind: "overhead",
                              action: "update",
                              id: row.item.id,
                              name: String(data.get("name") ?? ""),
                              category: String(data.get("category") ?? "Other"),
                              cycle: String(data.get("cycle") ?? "monthly"),
                              currency: String(data.get("currency") ?? "USD"),
                              amount: Number(data.get("amount") ?? 0),
                              date: String(data.get("date") ?? ""),
                              projectId: String(data.get("projectId") ?? ""),
                              note: String(data.get("note") ?? ""),
                              active: data.get("active") === "yes",
                            });
                            if (ok) setOpenId(null);
                          }}
                        >
                          <Text name="name" label="Name" defaultValue={row.item.name} />
                          <Select name="category" label="Category" options={categories.map((item) => ({ value: item, label: item }))} defaultValue={row.item.category} />
                          <Select name="cycle" label="Cycle" options={[{ value: "monthly", label: "Monthly" }, { value: "once", label: "One time" }]} defaultValue={row.item.cycle} />
                          <Select name="currency" label="Currency" options={currencies.map((item) => ({ value: item, label: item }))} defaultValue={row.item.currency} />
                          <Text name="amount" label="Amount" type="number" defaultValue={String(row.item.amount)} />
                          <Text name="date" label="Date" type="date" defaultValue={row.item.date} />
                          <Select name="projectId" label="Project" options={[{ value: "", label: "Shared" }, ...projects.map((project) => ({ value: project.id, label: project.title }))]} defaultValue={row.item.projectId} />
                          <Select name="active" label="Active" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "Paused" }]} defaultValue={row.item.active ? "yes" : "no"} />
                          <Text name="note" label="Note" defaultValue={row.item.note} />
                          <div className="flex items-center gap-4">
                            <button type="submit" disabled={busy} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">Save</button>
                            <Remove busy={busy} onRemove={() => onSave({ kind: "overhead", action: "delete", id: row.item.id })} />
                          </div>
                        </form>
                      ) : (
                        <form
                          className="grid gap-3 sm:grid-cols-3"
                          onSubmit={async (event) => {
                            event.preventDefault();
                            const data = new FormData(event.currentTarget);
                            const ok = await onSave({
                              kind: "investment",
                              action: "update",
                              id: row.item.id,
                              section: String(data.get("section") ?? ""),
                              amount: Number(data.get("amount") ?? 0),
                              date: String(data.get("date") ?? ""),
                              note: String(data.get("note") ?? ""),
                            });
                            if (ok) setOpenId(null);
                          }}
                        >
                          <Text name="section" label="Name" defaultValue={row.item.section} />
                          <Text name="amount" label="Amount in USD" type="number" defaultValue={String(row.item.amount)} />
                          <Text name="date" label="Date" type="date" defaultValue={row.item.date} />
                          <Text name="note" label="Note" defaultValue={row.item.note} />
                          <div className="flex items-center gap-4">
                            <button type="submit" disabled={busy} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">Save</button>
                            <Remove busy={busy} onRemove={() => onSave({ kind: "investment", action: "delete", id: row.item.id })} />
                          </div>
                        </form>
                      )}
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
          {rows.length > 0 ? (
            <tfoot>
              <tr className="border-t border-slate-200 font-semibold text-slate-950">
                <td className="px-4 py-3" colSpan={5}>Total costs</td>
                <td className="px-4 py-3">{taka(total)}</td>
                <td />
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
  );
}

function Rules({
  settings,
  busy,
  onSave,
}: {
  settings: TreasurySettings;
  busy: boolean;
  onSave: (settings: TreasurySettings) => Promise<boolean>;
}) {
  return (
    <form
      className="grid max-w-xl gap-3 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        void onSave({
          usdToBdt: Number(data.get("usdToBdt")),
          eurToBdt: Number(data.get("eurToBdt")),
          taxPercent: Number(data.get("taxPercent")),
          marketingPercent: Number(data.get("marketingPercent")),
          founderPercent: Number(data.get("founderPercent")),
          reservePercent: Number(data.get("reservePercent")),
        });
      }}
    >
      <h2 className="font-display text-lg font-semibold text-slate-950 sm:col-span-2">Rates and reserves</h2>
      <p className="text-sm text-slate-500 sm:col-span-2">Every taka total uses these rates. Reserves are a percent of collections, not of profit.</p>
      <Text name="usdToBdt" label="1 USD in BDT" type="number" defaultValue={String(settings.usdToBdt)} />
      <Text name="eurToBdt" label="1 EUR in BDT" type="number" defaultValue={String(settings.eurToBdt)} />
      <Text name="taxPercent" label="Tax %" type="number" defaultValue={String(settings.taxPercent)} />
      <Text name="marketingPercent" label="Marketing %" type="number" defaultValue={String(settings.marketingPercent)} />
      <Text name="founderPercent" label="Founder %" type="number" defaultValue={String(settings.founderPercent)} />
      <Text name="reservePercent" label="Internal reserve %" type="number" defaultValue={String(settings.reservePercent)} />
      <button type="submit" disabled={busy} className="w-fit inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800 disabled:opacity-60">Save rules</button>
    </form>
  );
}

function Text({ name, label, type = "text", defaultValue }: { name: string; label: string; type?: string; defaultValue?: string }) {
  return (
    <label className="block text-sm text-slate-600">
      {label}
      <input name={name} type={type} step={type === "number" ? "0.01" : undefined} min={type === "number" ? "0" : undefined} defaultValue={defaultValue} required={type !== "text" || name === "name" || name === "section"} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900" />
    </label>
  );
}

function Select({ name, label, options, defaultValue }: { name: string; label: string; options: { value: string; label: string }[]; defaultValue?: string }) {
  return (
    <label className="block text-sm text-slate-600">
      {label}
      <select name={name} defaultValue={defaultValue} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900">
        {options.map((option) => (
          <option key={option.value || "none"} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

/** Asks once more before removing. Removed rows can be put back from Recently deleted. */
function Remove({ busy, onRemove }: { busy: boolean; onRemove: () => Promise<boolean> }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" disabled={busy} onClick={() => setAsking(true)} className="min-h-9 font-semibold text-red-700">
        Remove
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap">
      <button type="button" disabled={busy} onClick={() => void onRemove()} className="min-h-9 font-semibold text-red-700 underline underline-offset-2">
        Yes, remove
      </button>
      <button type="button" onClick={() => setAsking(false)} className="min-h-9 font-semibold text-slate-700">
        Keep
      </button>
    </span>
  );
}
