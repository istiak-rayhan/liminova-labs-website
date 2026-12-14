import type {
  CmsInvestment,
  CmsOverhead,
  CmsPayout,
  CmsProject,
  CmsStore,
  MoneyCurrency,
  TreasurySettings,
} from "@/lib/cms-types";

export const defaultTreasury: TreasurySettings = {
  usdToBdt: 120,
  eurToBdt: 136,
  taxPercent: 5,
  marketingPercent: 15,
  founderPercent: 20,
  reservePercent: 50,
};

export function treasuryOf(store: Pick<CmsStore, "treasury">): TreasurySettings {
  const saved = store.treasury;
  if (!saved) return defaultTreasury;
  return {
    usdToBdt: positive(saved.usdToBdt, defaultTreasury.usdToBdt),
    eurToBdt: positive(saved.eurToBdt, defaultTreasury.eurToBdt),
    taxPercent: percent(saved.taxPercent, defaultTreasury.taxPercent),
    marketingPercent: percent(saved.marketingPercent, defaultTreasury.marketingPercent),
    founderPercent: percent(saved.founderPercent, defaultTreasury.founderPercent),
    reservePercent: percent(saved.reservePercent, defaultTreasury.reservePercent),
  };
}

function positive(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function percent(value: number, fallback: number) {
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : fallback;
}

export function toBdt(amount: number, currency: MoneyCurrency | undefined, rates: TreasurySettings) {
  const value = Number(amount) || 0;
  if (currency === "BDT") return value;
  if (currency === "EUR") return value * rates.eurToBdt;
  return value * rates.usdToBdt;
}

export function toUsd(amount: number, currency: MoneyCurrency | undefined, rates: TreasurySettings) {
  const rate = rates.usdToBdt || 1;
  return toBdt(amount, currency, rates) / rate;
}

export function taka(value: number) {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return `${rounded < 0 ? "-" : ""}৳${Math.abs(rounded).toLocaleString("en-US")}`;
}

export function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

/** Formats an amount in the given currency (USD when none is set). */
export function moneyIn(value: number, currency: MoneyCurrency | undefined) {
  if (currency === "BDT") return taka(value);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency ?? "USD",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function todayInDhaka(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function shiftDate(iso: string, days: number) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function finalizedOf(project: CmsProject) {
  if (typeof project.finalizedValue === "number" && Number.isFinite(project.finalizedValue)) {
    return project.finalizedValue;
  }
  if (typeof project.dealValue === "number" && Number.isFinite(project.dealValue)) {
    return project.dealValue;
  }
  return 0;
}

export function receivedOf(project: CmsProject) {
  return (project.receipts ?? []).reduce(
    (sum, receipt) => sum + (Number(receipt.amount) || 0),
    0,
  );
}

export function receivedUsd(project: CmsProject, rates: TreasurySettings) {
  return (project.receipts ?? []).reduce(
    (sum, receipt) => sum + toUsd(receipt.amount, receipt.currency, rates),
    0,
  );
}

export function receivedBdt(project: CmsProject, rates: TreasurySettings) {
  return (project.receipts ?? []).reduce(
    (sum, receipt) => sum + toBdt(receipt.amount, receipt.currency, rates),
    0,
  );
}

export function finalizedUsd(project: CmsProject, rates: TreasurySettings) {
  return toUsd(finalizedOf(project), project.valueCurrency, rates);
}

export function finalizedBdt(project: CmsProject, rates: TreasurySettings) {
  return toBdt(finalizedOf(project), project.valueCurrency, rates);
}

/** Money received on a project, converted into the project's own currency. */
export function receivedInOwnCurrency(project: CmsProject, rates: TreasurySettings) {
  const unit = toBdt(1, project.valueCurrency, rates) || 1;
  return receivedBdt(project, rates) / unit;
}

export function remainingOf(project: CmsProject) {
  return Math.max(0, finalizedOf(project) - receivedOf(project));
}

export function incomeBetween(
  projects: CmsProject[],
  start: string,
  end: string,
  rates: TreasurySettings = defaultTreasury,
) {
  let sum = 0;
  for (const project of projects) {
    for (const receipt of project.receipts ?? []) {
      if (receipt.date >= start && receipt.date <= end) sum += toUsd(receipt.amount, receipt.currency, rates);
    }
  }
  return sum;
}

export function incomeBetweenBdt(
  projects: CmsProject[],
  start: string,
  end: string,
  rates: TreasurySettings = defaultTreasury,
) {
  let sum = 0;
  for (const project of projects) {
    for (const receipt of project.receipts ?? []) {
      if (receipt.date >= start && receipt.date <= end) sum += toBdt(receipt.amount, receipt.currency, rates);
    }
  }
  return sum;
}

export function cleanCompany(value: string | undefined) {
  return (value ?? "").trim().replace(/\s+/g, " ").slice(0, 160);
}

export function companyNames(projects: { company?: string }[]) {
  const seen = new Map<string, string>();
  for (const project of projects) {
    const name = cleanCompany(project.company);
    if (!name) continue;
    const key = name.toLowerCase();
    if (!seen.has(key)) seen.set(key, name);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export function totalsByMonth(rows: { date: string; value: number }[]) {
  const buckets = new Map<string, number>();
  for (const row of rows) {
    const month = row.date.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) continue;
    buckets.set(month, (buckets.get(month) ?? 0) + row.value);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, value]) => ({ month, label: monthLabel(month), value }));
}

/** Every month from the first to the last, both included, oldest first. */
export function monthsBetween(first: string, last: string) {
  const months: string[] = [];
  let [year, month] = first.split("-").map(Number);
  while (months.length < 600) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    if (key > last) break;
    months.push(key);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

/** The month that many months earlier, as YYYY-MM. */
export function monthsBack(month: string, count: number) {
  const [year, mon] = month.split("-").map(Number);
  return new Date(Date.UTC(year, mon - 1 - count, 1)).toISOString().slice(0, 7);
}

/** Chart points by month with the empty months filled in, at least `atLeast` long. */
export function monthSeries(
  rows: { date: string; value: number }[],
  last: string,
  atLeast = 6,
  atMost = 12,
) {
  const totals = new Map(totalsByMonth(rows).map((row) => [row.month, row.value]));
  const known = [...totals.keys()].sort();
  const end = known.length && known[known.length - 1] > last ? known[known.length - 1] : last;
  const fewest = monthsBack(end, atLeast - 1);
  const start = known.length && known[0] < fewest ? known[0] : fewest;
  return monthsBetween(start, end)
    .slice(-atMost)
    .map((month) => ({ key: month, label: monthLabel(month), value: totals.get(month) ?? 0 }));
}

export function monthLabel(month: string) {
  const [year, mon] = month.split("-").map(Number);
  if (!year || !mon) return month;
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, mon - 1, 1)));
}

export function memberDue(project: CmsProject, memberId: string, payouts: CmsPayout[]) {
  const share = (project.shares ?? []).find((item) => item.memberId === memberId);
  const percent = share?.percent ?? 0;
  const owed = (percent / 100) * receivedOf(project);
  const paid = payouts
    .filter((payout) => payout.projectId === project.id && payout.memberId === memberId)
    .reduce((sum, payout) => sum + (Number(payout.amount) || 0), 0);
  return {
    percent,
    owed,
    paid,
    remaining: Math.max(0, Math.round((owed - paid) * 100) / 100),
  };
}

export function investmentTotal(investments: CmsInvestment[]) {
  return investments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
}

export function monthStart(today = todayInDhaka()) {
  return `${today.slice(0, 7)}-01`;
}

export function weekStart(today = todayInDhaka()) {
  return shiftDate(today, -6);
}

export function recentWeekIncome(
  projects: CmsProject[],
  weeks = 8,
  now = new Date(),
  rates: TreasurySettings = defaultTreasury,
) {
  const today = todayInDhaka(now);
  const rows: { label: string; value: number }[] = [];
  for (let index = weeks - 1; index >= 0; index -= 1) {
    const end = shiftDate(today, -index * 7);
    const start = shiftDate(end, -6);
    const label = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(`${end}T00:00:00Z`));
    rows.push({ label, value: incomeBetween(projects, start, end, rates) });
  }
  return rows;
}

export function memberDueBdt(project: CmsProject, memberId: string, payouts: CmsPayout[], rates: TreasurySettings) {
  const share = (project.shares ?? []).find((item) => item.memberId === memberId);
  const percent = share?.percent ?? 0;
  const owed = (percent / 100) * receivedBdt(project, rates);
  const paid = payouts
    .filter((payout) => payout.projectId === project.id && payout.memberId === memberId)
    .reduce((sum, payout) => sum + toBdt(payout.amount, payout.currency, rates), 0);
  return {
    percent,
    owed,
    paid,
    remaining: Math.max(0, Math.round((owed - paid) * 100) / 100),
  };
}

export type TreasuryPicture = {
  gross: number;
  mrr: number;
  retainers: number;
  overhead: number;
  direct: number;
  payouts: number;
  tax: number;
  marketing: number;
  founder: number;
  reserve: number;
  net: number;
  rates: TreasurySettings;
};

export function treasuryPicture(
  store: Pick<CmsStore, "projects" | "payouts" | "investments" | "overhead" | "treasury">,
  month = todayInDhaka().slice(0, 7),
): TreasuryPicture {
  const rates = treasuryOf(store);
  const inMonth = (date: string) => date.startsWith(month);

  let gross = 0;
  let mrr = 0;
  let retainers = 0;
  for (const project of store.projects) {
    for (const receipt of project.receipts ?? []) {
      if (inMonth(receipt.date)) gross += toBdt(receipt.amount, receipt.currency, rates);
    }
    if (project.billing === "retainer" && project.status !== "completed" && (project.monthlyValue ?? 0) > 0) {
      mrr += toBdt(project.monthlyValue ?? 0, project.valueCurrency, rates);
      retainers += 1;
    }
  }

  let overhead = 0;
  let direct = 0;
  for (const item of store.overhead ?? []) {
    const value = toBdt(item.amount, item.currency, rates);
    if (item.cycle === "monthly" && item.active && item.date.slice(0, 7) <= month) overhead += value;
    if (item.cycle === "once" && inMonth(item.date)) direct += value;
  }
  for (const item of store.investments ?? []) {
    if (inMonth(item.date)) direct += toBdt(item.amount, "USD", rates);
  }

  let payouts = 0;
  for (const payout of store.payouts ?? []) {
    if (inMonth(payout.date)) payouts += toBdt(payout.amount, payout.currency, rates);
  }

  const tax = (gross * rates.taxPercent) / 100;
  const marketing = (gross * rates.marketingPercent) / 100;
  const founder = (gross * rates.founderPercent) / 100;
  const reserve = (gross * rates.reservePercent) / 100;
  const net = gross - tax - marketing - founder - reserve - overhead - direct - payouts;

  return { gross, mrr, retainers, overhead, direct, payouts, tax, marketing, founder, reserve, net, rates };
}

export function dueToTeam(
  projects: CmsProject[],
  memberIds: string[],
  payouts: CmsPayout[],
  rates: TreasurySettings,
) {
  let owed = 0;
  let paid = 0;
  for (const memberId of memberIds) {
    for (const project of projects) {
      const row = memberDueBdt(project, memberId, payouts, rates);
      owed += row.owed;
      paid += row.paid;
    }
  }
  return { owed, paid, left: Math.max(0, Math.round((owed - paid) * 100) / 100) };
}

export function projectBooks(project: CmsProject, payouts: CmsPayout[], overhead: CmsOverhead[], rates: TreasurySettings) {
  const contract = finalizedBdt(project, rates);
  const collected = receivedBdt(project, rates);
  const paidOut = payouts
    .filter((item) => item.projectId === project.id)
    .reduce((sum, item) => sum + toBdt(item.amount, item.currency, rates), 0);
  const costs = overhead
    .filter((item) => item.projectId === project.id)
    .reduce((sum, item) => sum + toBdt(item.amount, item.currency, rates), 0);
  const profit = collected - costs - paidOut;
  const margin = collected > 0 ? profit / collected : 0;
  return { contract, collected, paidOut, costs, profit, margin };
}
