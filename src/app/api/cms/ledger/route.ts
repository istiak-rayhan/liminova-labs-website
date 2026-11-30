import { NextResponse } from "next/server";
import { canManageTeam } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import {
  addInvestment,
  addOverhead,
  addPayout,
  addProjectReceipt,
  deleteInvestment,
  deleteOverhead,
  deletePayout,
  deleteProjectReceipt,
  getCmsStore,
  saveTreasury,
  setMemberDefaultShare,
  setProjectShare,
  toPublicTeamMember,
  updateInvestment,
  updateOverhead,
  updatePayout,
  updateProjectBooks,
} from "@/lib/cms";
import type { CmsStore, MoneyCurrency, OverheadCategory, TreasurySettings } from "@/lib/cms-types";
import { memberDueBdt, toBdt, treasuryOf } from "@/lib/finance";

const currencies = new Set<MoneyCurrency>(["BDT", "USD", "EUR"]);
const categories = new Set<OverheadCategory>(["Software", "Hosting", "Workspace", "Marketing", "Other"]);

function amountOf(value: unknown) {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100) / 100;
}

function positiveAmount(value: unknown) {
  const amount = amountOf(value);
  if (amount === null || amount <= 0) return null;
  return amount;
}

function dateOf(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return value;
}

function currencyOf(value: unknown): MoneyCurrency {
  return typeof value === "string" && currencies.has(value as MoneyCurrency) ? (value as MoneyCurrency) : "USD";
}

function noteOf(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 240) : "";
}

function methodOf(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 40) : "";
}

function payoutLimit(store: CmsStore, projectId: string, memberId: string, amount: number, currency: MoneyCurrency, ignoreId?: string) {
  const project = store.projects.find((item) => item.id === projectId);
  if (!project) return "Project not found.";
  const rates = treasuryOf(store);
  const payouts = (store.payouts ?? []).filter((item) => item.id !== ignoreId);
  const due = memberDueBdt(project, memberId, payouts, rates);
  if (due.percent <= 0) return "This person has no share on that project.";
  if (toBdt(amount, currency, rates) > due.remaining + 1) return "Amount is higher than what is still due.";
  return null;
}

async function snapshot() {
  const store = await getCmsStore();
  return {
    investments: store.investments ?? [],
    payouts: store.payouts ?? [],
    projects: store.projects,
    overhead: store.overhead ?? [],
    treasury: treasuryOf(store),
    team: store.team.map(toPublicTeamMember),
  };
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canManageTeam(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const kind = typeof body.kind === "string" ? body.kind : "";
  const action = typeof body.action === "string" ? body.action : "";

  try {
    if (kind === "investment" && action === "delete" && typeof body.id === "string") {
      await deleteInvestment(body.id);
    } else if (kind === "payout" && action === "delete" && typeof body.id === "string") {
      await deletePayout(body.id);
    } else if (kind === "overhead" && action === "delete" && typeof body.id === "string") {
      await deleteOverhead(body.id);
    } else if (kind === "receipt" && action === "delete" && typeof body.projectId === "string" && typeof body.id === "string") {
      await deleteProjectReceipt(body.projectId, body.id);
    } else if (kind === "share" && action === "set") {
      const percent = typeof body.percent === "number" ? body.percent : Number(body.percent);
      if (typeof body.projectId !== "string" || typeof body.memberId !== "string" || !Number.isFinite(percent) || percent < 0 || percent > 100) {
        return NextResponse.json({ error: "Project, person, and a percent from 0 to 100 are required." }, { status: 400 });
      }
      const updated = await setProjectShare(body.projectId, body.memberId, Math.round(percent * 100) / 100);
      if (!updated) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    } else if (kind === "member" && action === "share") {
      const percent = typeof body.percent === "number" ? body.percent : Number(body.percent);
      if (typeof body.memberId !== "string" || !Number.isFinite(percent) || percent < 0 || percent > 100) {
        return NextResponse.json({ error: "A person and a percent from 0 to 100 are required." }, { status: 400 });
      }
      const updated = await setMemberDefaultShare(body.memberId, Math.round(percent * 100) / 100);
      if (!updated) return NextResponse.json({ error: "Person not found." }, { status: 404 });
    } else if (kind === "settings" && action === "save") {
      const settings = body.settings as Partial<TreasurySettings> | undefined;
      const next: TreasurySettings = {
        usdToBdt: positiveAmount(settings?.usdToBdt) ?? 0,
        eurToBdt: positiveAmount(settings?.eurToBdt) ?? 0,
        taxPercent: amountOf(settings?.taxPercent) ?? -1,
        marketingPercent: amountOf(settings?.marketingPercent) ?? -1,
        founderPercent: amountOf(settings?.founderPercent) ?? -1,
        reservePercent: amountOf(settings?.reservePercent) ?? -1,
      };
      const percents = [next.taxPercent, next.marketingPercent, next.founderPercent, next.reservePercent];
      if (next.usdToBdt <= 0 || next.eurToBdt <= 0 || percents.some((item) => item < 0 || item > 100)) {
        return NextResponse.json({ error: "Rates must be above zero and each reserve from 0 to 100." }, { status: 400 });
      }
      await saveTreasury(next);
    } else if (kind === "commercial" && action === "save" && typeof body.projectId === "string") {
      const billing = body.billing === "retainer" ? "retainer" : "once";
      const finalizedValue = amountOf(body.finalizedValue) ?? 0;
      const monthlyValue = amountOf(body.monthlyValue) ?? 0;
      const completion = amountOf(body.completion) ?? 0;
      if (completion > 100) {
        return NextResponse.json({ error: "Completion is a percent from 0 to 100." }, { status: 400 });
      }
      const updated = await updateProjectBooks(body.projectId, {
        company: typeof body.company === "string" ? body.company.trim().slice(0, 160) : "",
        billing,
        valueCurrency: currencyOf(body.valueCurrency),
        finalizedValue,
        monthlyValue: billing === "retainer" ? monthlyValue : 0,
        completion,
      });
      if (!updated) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    } else if (kind === "receipt" && action === "add" && typeof body.projectId === "string") {
      const amount = positiveAmount(body.amount);
      const date = dateOf(body.date);
      if (!amount || !date) {
        return NextResponse.json({ error: "Amount and date are required." }, { status: 400 });
      }
      const saved = await addProjectReceipt(body.projectId, {
        amount,
        date,
        currency: currencyOf(body.currency),
        method: typeof body.method === "string" ? body.method.trim().slice(0, 40) : "",
        note: typeof body.note === "string" ? body.note.trim().slice(0, 240) : "",
      });
      if (!saved) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    } else if (kind === "overhead" && action === "add") {
      const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
      const amount = positiveAmount(body.amount);
      const date = dateOf(body.date);
      const category = categories.has(body.category as OverheadCategory) ? (body.category as OverheadCategory) : null;
      const cycle = body.cycle === "monthly" || body.cycle === "once" ? body.cycle : null;
      if (!name || !amount || !date || !category || !cycle) {
        return NextResponse.json({ error: "Name, category, amount, and date are required." }, { status: 400 });
      }
      await addOverhead({
        name,
        category,
        cycle,
        currency: currencyOf(body.currency),
        amount,
        date,
        projectId: typeof body.projectId === "string" ? body.projectId : "",
        active: body.active !== false,
        note: typeof body.note === "string" ? body.note.trim().slice(0, 240) : "",
      });
    } else if (kind === "investment" && action === "add") {
      const section = typeof body.section === "string" ? body.section.trim() : "";
      const amount = positiveAmount(body.amount);
      const date = dateOf(body.date);
      if (!section || !amount || !date) {
        return NextResponse.json({ error: "Section, amount, and date are required." }, { status: 400 });
      }
      await addInvestment({
        section: section.slice(0, 80),
        amount,
        date,
        note: typeof body.note === "string" ? body.note.trim().slice(0, 240) : "",
      });
    } else if (kind === "payout" && (action === "add" || action === "update")) {
      const amount = positiveAmount(body.amount);
      const date = dateOf(body.date);
      if (typeof body.projectId !== "string" || typeof body.memberId !== "string" || !amount || !date) {
        return NextResponse.json({ error: "Project, person, amount, and date are required." }, { status: 400 });
      }
      if (action === "update" && typeof body.id !== "string") {
        return NextResponse.json({ error: "Missing payout." }, { status: 400 });
      }
      const store = await getCmsStore();
      const limit = payoutLimit(store, body.projectId, body.memberId, amount, currencyOf(body.currency), action === "update" ? body.id as string : undefined);
      if (limit === "Project not found.") return NextResponse.json({ error: limit }, { status: 404 });
      if (limit) return NextResponse.json({ error: limit }, { status: 400 });
      const input = {
        projectId: body.projectId,
        memberId: body.memberId,
        amount,
        date,
        currency: currencyOf(body.currency),
        method: methodOf(body.method),
        note: noteOf(body.note),
      };
      if (action === "update") {
        const saved = await updatePayout(body.id as string, input);
        if (!saved) return NextResponse.json({ error: "Payout not found." }, { status: 404 });
      } else {
        await addPayout(input);
      }
    } else if (kind === "overhead" && action === "update" && typeof body.id === "string") {
      const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
      const amount = positiveAmount(body.amount);
      const date = dateOf(body.date);
      const category = categories.has(body.category as OverheadCategory) ? (body.category as OverheadCategory) : null;
      const cycle = body.cycle === "monthly" || body.cycle === "once" ? body.cycle : null;
      if (!name || !amount || !date || !category || !cycle) {
        return NextResponse.json({ error: "Name, category, amount, and date are required." }, { status: 400 });
      }
      const saved = await updateOverhead(body.id, {
        name,
        category,
        cycle,
        currency: currencyOf(body.currency),
        amount,
        date,
        projectId: typeof body.projectId === "string" ? body.projectId : "",
        active: body.active !== false,
        note: noteOf(body.note),
      });
      if (!saved) return NextResponse.json({ error: "Cost not found." }, { status: 404 });
    } else if (kind === "investment" && action === "update" && typeof body.id === "string") {
      const section = typeof body.section === "string" ? body.section.trim() : "";
      const amount = positiveAmount(body.amount);
      const date = dateOf(body.date);
      if (!section || !amount || !date) {
        return NextResponse.json({ error: "Section, amount, and date are required." }, { status: 400 });
      }
      const saved = await updateInvestment(body.id, {
        section: section.slice(0, 80),
        amount,
        date,
        note: noteOf(body.note),
      });
      if (!saved) return NextResponse.json({ error: "Cost not found." }, { status: 404 });
    } else {
      return NextResponse.json({ error: "Unknown ledger action." }, { status: 400 });
    }

    return NextResponse.json(await snapshot());
  } catch {
    return NextResponse.json({ error: "Could not update the ledger." }, { status: 500 });
  }
}
