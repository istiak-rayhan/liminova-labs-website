import Link from "next/link";
import BarList from "@/components/admin/BarList";
import ColumnChart from "@/components/admin/ColumnChart";
import ExportCsv from "@/components/admin/ExportCsv";
import { getCmsStore } from "@/lib/cms";
import { taka, todayInDhaka } from "@/lib/finance";
import { requireArea } from "@/lib/guard";
import { buildReport, leadStages, statusLabels } from "@/lib/report";
import { datedRows, earliestDate, presets, rangeLabel, rangeReport, readRange } from "@/lib/report-range";

type Props = {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
};

const card = "rounded-3xl border border-slate-200 bg-white p-5 sm:p-6";
const heading = "font-display text-xl font-semibold tracking-tight text-ink";

export default async function AdminReportsPage({ searchParams }: Props) {
  await requireArea("reports");
  const [params, store] = await Promise.all([searchParams, getCmsStore()]);
  const today = todayInDhaka();
  const rows = datedRows(store);
  const range = readRange(params, today, earliestDate(rows, today));
  const period = rangeReport(rows, range);
  const report = buildReport(store);
  const every = period.weekly ? "week" : "month";
  const dateInput =
    "h-11 rounded-xl border border-slate-300 bg-white px-3 text-[0.95rem] text-ink outline-none focus:border-brand focus:ring-4 focus:ring-emerald-100";

  const stats = [
    {
      label: "Collected",
      value: taka(period.collected),
      hint: period.before ? `${taka(period.before.collected)} in the period before` : "Since the first receipt",
    },
    {
      label: "Paid out and spent",
      value: taka(period.spent),
      hint: "Payouts and one-time costs, without monthly overhead",
    },
    {
      label: "New briefs",
      value: String(period.leads),
      hint: period.before ? `${period.before.leads} in the period before` : "Since the first brief",
    },
    {
      label: "Win rate",
      value: period.winRate === null ? "—" : `${Math.round(period.winRate * 100)}%`,
      hint: period.closed
        ? `${period.won} won of ${period.closed} closed briefs from this period`
        : "No brief from this period is won or lost yet",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <nav aria-label="Period" className="flex flex-wrap gap-2">
          {presets.map((item) => (
            <Link
              key={item.id}
              href={`/admin/reports?range=${item.id}`}
              aria-current={range.preset === item.id ? "true" : undefined}
              scroll={false}
              className={`inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium ${
                range.preset === item.id
                  ? "bg-ink text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <form
          key={`${range.from}-${range.to}`}
          method="get"
          className="flex flex-wrap items-center gap-2 xl:ml-auto"
        >
          <input type="hidden" name="range" value="custom" />
          <input aria-label="From" type="date" name="from" required defaultValue={range.from} className={dateInput} />
          <span className="text-[0.95rem] text-slate-600">to</span>
          <input aria-label="To" type="date" name="to" required defaultValue={range.to} className={dateInput} />
          <button
            type="submit"
            className="inline-flex h-11 items-center rounded-full border border-slate-300 bg-white px-5 text-[0.95rem] font-medium text-ink hover:bg-slate-50"
          >
            Apply
          </button>
        </form>
      </div>
      <p className="text-[0.95rem] text-slate-600">
        {rangeLabel(range)}. Money is in taka at the rates set in Treasury.
      </p>

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-3xl border border-slate-200 bg-white p-5">
            <dt className="text-sm text-slate-600">{stat.label}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">{stat.value}</dd>
            <dd className="mt-1 text-sm text-slate-600">{stat.hint}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ColumnChart title={`Collected by ${every}`} points={period.incomeSeries} unit="taka" />
        <ColumnChart title={`New briefs by ${every}`} points={period.leadSeries} unit="count" />
        <BarList
          title="Where these briefs are now"
          rows={leadStages.map((stage) => ({
            label: stage.label,
            value: period.byStage(stage.id),
            bar: "bg-brand",
          }))}
        />
        <BarList
          title="What people ask for"
          hint={period.byType.length ? undefined : "No briefs in this period."}
          rows={period.byType.map((row) => ({ ...row, bar: "bg-brand" }))}
        />
      </div>

      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className={heading}>Money by project</h2>
            <p className="mt-1 text-[0.95rem] text-slate-600">
              {taka(report.earned)} received in all, {taka(report.toCollect)} still to collect. Spent
              is project costs plus payouts.
            </p>
          </div>
          <ExportCsv
            name={`projects-${range.from}-to-${range.to}.csv`}
            rows={[
              ["Project", "Company", "Status", "Contract (BDT)", "Received in period (BDT)", "Received in all (BDT)", "Spent (BDT)", "Still to collect (BDT)"],
              ...report.projectMoney.map((row) => [
                row.title,
                row.company,
                statusLabels[row.status],
                Math.round(row.finalized),
                Math.round(period.receivedBy.get(row.id) ?? 0),
                Math.round(row.received),
                Math.round(row.spent),
                Math.round(row.remaining),
              ]),
            ]}
          />
        </div>
        <Table
          headings={["Project", "Status", "Contract", "In this period", "In all", "Spent", "To collect"]}
          rows={report.projectMoney.map((row) => ({
            id: row.id,
            cells: [
              <Link key="title" href={`/admin/projects/${encodeURIComponent(row.id)}?tab=money`} className="font-medium text-ink hover:underline">
                {row.title}
                {row.company !== "—" ? (
                  <span className="block text-sm font-normal text-slate-600">{row.company}</span>
                ) : null}
              </Link>,
              statusLabels[row.status],
              taka(row.finalized),
              taka(period.receivedBy.get(row.id) ?? 0),
              taka(row.received),
              taka(row.spent),
              taka(row.remaining),
            ],
          }))}
          textColumns={2}
        />
      </section>

      <section className={card}>
        <h2 className={heading}>Money by company</h2>
        <p className="mt-1 text-[0.95rem] text-slate-600">All time.</p>
        <Table
          headings={["Company", "Projects", "Received", "Spent", "To collect"]}
          rows={report.byCompany.map((row) => ({
            id: row.company,
            cells: [
              <span key="company" className="font-medium text-ink">{row.company}</span>,
              row.projects,
              taka(row.received),
              taka(row.spent),
              taka(row.remaining),
            ],
          }))}
          textColumns={1}
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section className={card}>
          <h2 className={heading}>Next steps</h2>
          {report.nextActions.length === 0 ? (
            <p className="mt-3 text-[0.95rem] text-slate-600">No open project has a next step written down.</p>
          ) : (
            <ul className="mt-2">
              {report.nextActions.map((item) => (
                <li key={item.id} className="border-t border-slate-100 py-3 first:border-t-0">
                  <Link href={`/admin/projects/${encodeURIComponent(item.id)}`} className="font-medium text-ink hover:underline">
                    {item.title}
                  </Link>
                  <p className="text-[0.95rem] text-slate-600">{item.nextAction}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={card}>
          <h2 className={heading}>Open tasks</h2>
          {report.openTasks.length === 0 ? (
            <p className="mt-3 text-[0.95rem] text-slate-600">No open tasks on active projects.</p>
          ) : (
            <ul className="mt-2">
              {report.openTasks.slice(0, 12).map((task) => (
                <li key={task.taskId} className="border-t border-slate-100 py-3 text-[0.95rem] first:border-t-0">
                  <span className="font-medium text-ink">{task.title}</span>
                  <Link href={`/admin/projects/${encodeURIComponent(task.projectId)}`} className="block text-slate-600 hover:underline">
                    {task.projectTitle}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {report.openTasks.length > 12 ? (
            <p className="mt-2 text-sm text-slate-600">And {report.openTasks.length - 12} more.</p>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Table({
  headings,
  rows,
  textColumns,
}: {
  headings: string[];
  rows: { id: string; cells: React.ReactNode[] }[];
  /** How many columns at the start hold text. The rest are numbers. */
  textColumns: number;
}) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[44rem] text-[0.95rem]">
        <thead className="text-sm text-slate-600">
          <tr>
            {headings.map((label, index) => (
              <th
                key={label}
                scope="col"
                className={`py-2 pr-4 font-medium last:pr-0 ${index < textColumns ? "text-left" : "text-right"}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-slate-100">
              {row.cells.map((cell, index) => (
                <td
                  key={headings[index]}
                  className={`py-3 pr-4 text-slate-700 last:pr-0 ${index < textColumns ? "" : "text-right tabular-nums"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
