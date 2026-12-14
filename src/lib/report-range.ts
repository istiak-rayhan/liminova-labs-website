import type { CmsStore } from "@/lib/cms-types";
import type { ChartPoint } from "@/components/admin/ColumnChart";
import {
  monthLabel,
  monthsBack,
  monthsBetween,
  shiftDate,
  toBdt,
  todayInDhaka,
  totalsByMonth,
  treasuryOf,
} from "@/lib/finance";

export const presets = [
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "year", label: "This year" },
  { id: "12m", label: "Last 12 months" },
  { id: "all", label: "All time" },
] as const;

export type Preset = (typeof presets)[number]["id"] | "custom";
export type Range = { preset: Preset; from: string; to: string };

/** A real calendar day, not just the right shape. */
const isDay = (value: string | undefined): value is string =>
  Boolean(
    value &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      value >= "2000" &&
      new Date(`${value}T00:00:00Z`).toJSON()?.startsWith(value),
  );

export function readRange(
  params: { range?: string; from?: string; to?: string },
  today: string,
  earliest: string,
): Range {
  if (params.range === "custom" && isDay(params.from) && isDay(params.to)) {
    const [from, to] = [params.from, params.to].sort();
    return { preset: "custom", from, to };
  }
  const preset = presets.find((item) => item.id === params.range)?.id ?? "12m";
  const from = {
    "30d": shiftDate(today, -29),
    "90d": shiftDate(today, -89),
    year: `${today.slice(0, 4)}-01-01`,
    "12m": `${monthsBack(today.slice(0, 7), 11)}-01`,
    all: earliest < today ? earliest : today,
  }[preset];
  return { preset, from, to: today };
}

const daysIn = (range: { from: string; to: string }) =>
  Math.round((Date.parse(range.to) - Date.parse(range.from)) / 86_400_000) + 1;

const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

export const rangeLabel = (range: { from: string; to: string }) =>
  `${dayLabel(range.from)} ${range.from.slice(0, 4)} to ${dayLabel(range.to)} ${range.to.slice(0, 4)}`;

type Dated = { date: string; value: number };

/** Weeks for a short period, months for a longer one. */
function series(rows: Dated[], range: Range): ChartPoint[] {
  if (daysIn(range) > 100) {
    const totals = new Map(totalsByMonth(rows).map((row) => [row.month, row.value]));
    return monthsBetween(range.from.slice(0, 7), range.to.slice(0, 7)).map((month) => ({
      key: month,
      label: monthLabel(month),
      value: totals.get(month) ?? 0,
    }));
  }
  const points: ChartPoint[] = [];
  for (let end = range.to; end >= range.from; end = shiftDate(end, -7)) {
    const weekStart = shiftDate(end, -6);
    const start = weekStart < range.from ? range.from : weekStart;
    points.unshift({
      key: start,
      label: start === end ? dayLabel(end) : `${dayLabel(start)} – ${dayLabel(end)}`,
      value: rows
        .filter((row) => row.date >= start && row.date <= end)
        .reduce((sum, row) => sum + row.value, 0),
    });
  }
  return points;
}

/** Everything in the store that has a date, in the form the report needs. */
export function datedRows(store: CmsStore) {
  const rates = treasuryOf(store);
  const title = new Map(store.projects.map((project) => [project.id, project.title]));
  return {
    receipts: store.projects.flatMap((project) =>
      (project.receipts ?? []).map((item) => ({
        date: item.date,
        projectId: project.id,
        value: toBdt(item.amount, item.currency, rates),
      })),
    ),
    spend: [
      ...store.payouts.map((item) => ({
        date: item.date,
        projectId: item.projectId,
        label: `Payout, ${title.get(item.projectId) ?? "project"}`,
        value: toBdt(item.amount, item.currency, rates),
      })),
      ...(store.overhead ?? [])
        .filter((item) => item.cycle === "once")
        .map((item) => ({
          date: item.date,
          projectId: item.projectId,
          label: item.name,
          value: toBdt(item.amount, item.currency, rates),
        })),
      ...store.investments.map((item) => ({
        date: item.date,
        projectId: "",
        label: item.section,
        value: toBdt(item.amount, "USD", rates),
      })),
    ],
    leads: store.leads.map((lead) => ({
      date: todayInDhaka(new Date(lead.createdAt)),
      value: 1,
      lead,
    })),
  };
}

export function earliestDate(rows: ReturnType<typeof datedRows>, today: string) {
  return [...rows.receipts, ...rows.spend, ...rows.leads]
    .map((row) => row.date)
    .filter(isDay)
    .reduce((first, date) => (date < first ? date : first), today);
}

export function rangeReport(rows: ReturnType<typeof datedRows>, range: Range) {
  const length = daysIn(range);
  const before = { from: shiftDate(range.from, -length), to: shiftDate(range.from, -1) };
  const within = <T extends Dated>(items: T[], span: { from: string; to: string }) =>
    items.filter((item) => item.date >= span.from && item.date <= span.to);
  const sum = (items: Dated[]) => items.reduce((total, item) => total + item.value, 0);

  const receipts = within(rows.receipts, range);
  const spend = within(rows.spend, range);
  const leads = within(rows.leads, range);
  const won = leads.filter((row) => row.lead.stage === "won").length;
  const closed = won + leads.filter((row) => row.lead.stage === "lost").length;
  const types = new Map<string, number>();
  for (const { lead } of leads) types.set(lead.projectType, (types.get(lead.projectType) ?? 0) + 1);
  const receivedBy = new Map<string, number>();
  for (const row of receipts) {
    receivedBy.set(row.projectId, (receivedBy.get(row.projectId) ?? 0) + row.value);
  }

  return {
    weekly: length <= 100,
    collected: sum(receipts),
    // "All time" has nothing before it to compare with.
    before:
      range.preset === "all"
        ? null
        : {
            collected: sum(within(rows.receipts, before)),
            leads: within(rows.leads, before).length,
          },
    spent: sum(spend),
    leads: leads.length,
    winRate: closed ? won / closed : null,
    closed,
    won,
    byStage: (stage: string) => leads.filter((row) => row.lead.stage === stage).length,
    byType: [...types.entries()]
      .map(([label, value]) => ({ label: label || "Not given", value }))
      .sort((a, b) => b.value - a.value),
    receivedBy,
    incomeSeries: series(receipts, range),
    leadSeries: series(leads, range),
  };
}
