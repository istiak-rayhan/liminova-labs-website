import type { CmsOutreach } from "@/lib/cms-types";

export type OutreachOutcome = "open" | "responded" | "aligned" | "converted" | "wasted";

export type OutreachFlags = Pick<CmsOutreach, "responded" | "aligned" | "converted" | "wasted">;

export type OutreachDraft = {
  company: string;
  contactName: string;
  email: string;
  phone: string;
  source: string;
  credentials: string;
  approach: string;
  notes: string;
  firstMailSent: boolean;
  firstMailDate: string;
  secondMailSent: boolean;
  secondMailDate: string;
  followUpDate: string;
} & OutreachFlags;

/** One line of progress, worked out from the mail and reply fields. */
export type OutreachStage =
  | "unmailed"
  | "first"
  | "second"
  | "responded"
  | "aligned"
  | "converted"
  | "wasted";

export const outreachStages: { id: OutreachStage; label: string; tone: string }[] = [
  { id: "unmailed", label: "Not mailed", tone: "bg-slate-200 text-slate-700" },
  { id: "first", label: "First mail sent", tone: "bg-blue-100 text-blue-800" },
  { id: "second", label: "Second mail sent", tone: "bg-blue-100 text-blue-800" },
  { id: "responded", label: "Responded", tone: "bg-amber-100 text-amber-900" },
  { id: "aligned", label: "Aligned", tone: "bg-amber-100 text-amber-900" },
  { id: "converted", label: "Converted", tone: "bg-emerald-100 text-emerald-900" },
  { id: "wasted", label: "Wasted", tone: "bg-slate-200 text-slate-700" },
];

const limits = {
  company: 160,
  contactName: 160,
  email: 160,
  phone: 40,
  source: 160,
  credentials: 4000,
  approach: 4000,
  notes: 4000,
} as const;

function text(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function date(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  return value;
}

function flag(value: unknown) {
  return value === true;
}

export function sanitizeOutreach(
  input: Partial<Record<keyof OutreachDraft, unknown>>,
): OutreachDraft | { error: string } {
  const company = text(input.company, limits.company);
  if (!company) return { error: "Company is required." };
  const email = text(input.email, limits.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: `"${email}" is not a valid email address.` };
  }
  return {
    company,
    contactName: text(input.contactName, limits.contactName),
    email,
    phone: text(input.phone, limits.phone),
    source: text(input.source, limits.source),
    credentials: text(input.credentials, limits.credentials),
    approach: text(input.approach, limits.approach),
    notes: text(input.notes, limits.notes),
    firstMailSent: flag(input.firstMailSent),
    firstMailDate: date(input.firstMailDate),
    secondMailSent: flag(input.secondMailSent),
    secondMailDate: date(input.secondMailDate),
    followUpDate: date(input.followUpDate),
    responded: flag(input.responded),
    aligned: flag(input.aligned),
    converted: flag(input.converted),
    wasted: flag(input.wasted),
  };
}

export function outcomeOf(lead: OutreachFlags): OutreachOutcome {
  if (lead.wasted) return "wasted";
  if (lead.converted) return "converted";
  if (lead.aligned) return "aligned";
  if (lead.responded) return "responded";
  return "open";
}

export function stageOf(
  lead: OutreachFlags & Pick<CmsOutreach, "firstMailSent" | "secondMailSent">,
): OutreachStage {
  const outcome = outcomeOf(lead);
  if (outcome !== "open") return outcome;
  if (lead.secondMailSent) return "second";
  return lead.firstMailSent ? "first" : "unmailed";
}

type StageFields = OutreachFlags &
  Pick<OutreachDraft, "firstMailSent" | "firstMailDate" | "secondMailSent" | "secondMailDate">;

/** The fields to save when someone picks a stage. Keeps mail dates already on file. */
export function fieldsForStage(stage: OutreachStage, current: StageFields, today: string): StageFields {
  const closed = {
    responded: stage === "responded" || stage === "aligned" || stage === "converted",
    aligned: stage === "aligned" || stage === "converted",
    converted: stage === "converted",
    wasted: stage === "wasted",
  };
  const mail = {
    firstMailSent: current.firstMailSent,
    firstMailDate: current.firstMailDate,
    secondMailSent: current.secondMailSent,
    secondMailDate: current.secondMailDate,
  };
  if (stage === "unmailed") {
    return { ...closed, firstMailSent: false, firstMailDate: "", secondMailSent: false, secondMailDate: "" };
  }
  if (stage === "first") {
    return {
      ...closed,
      firstMailSent: true,
      firstMailDate: mail.firstMailDate || today,
      secondMailSent: false,
      secondMailDate: "",
    };
  }
  if (stage === "second") {
    return {
      ...closed,
      firstMailSent: true,
      firstMailDate: mail.firstMailDate || today,
      secondMailSent: true,
      secondMailDate: mail.secondMailDate || today,
    };
  }
  return { ...closed, ...mail };
}

const FOLLOW_UP_DAYS = 4;

function addDays(iso: string, days: number) {
  const value = new Date(`${iso}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/**
 * When to get back to someone: the date set by hand, or four days after the
 * first mail while there is no reply and no second mail. Empty means never.
 */
export function nextFollowUp(
  row: OutreachFlags &
    Pick<CmsOutreach, "firstMailSent" | "firstMailDate" | "secondMailSent" | "followUpDate">,
) {
  if (row.converted || row.wasted) return "";
  if (row.followUpDate) return row.followUpDate;
  if (row.responded || !row.firstMailSent || row.secondMailSent || !row.firstMailDate) return "";
  return addDays(row.firstMailDate, FOLLOW_UP_DAYS);
}

export function followUpDue(row: Parameters<typeof nextFollowUp>[0], today: string) {
  const next = nextFollowUp(row);
  return Boolean(next) && next <= today;
}

// ---------------------------------------------------------------- CSV import

/** Reads CSV text, including quoted cells with commas, quotes and line breaks. */
export function parseCsv(input: string): string[][] {
  const source = input.replace(/^﻿/, "");
  const separator = (source.split("\n", 1)[0].match(/;/g) ?? []).length >
    (source.split("\n", 1)[0].match(/,/g) ?? []).length
    ? ";"
    : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((cells) => cells.some((value) => value.trim()));
}

const columnNames: Record<string, keyof OutreachDraft> = {
  company: "company",
  "company name": "company",
  business: "company",
  organization: "company",
  organisation: "company",
  name: "contactName",
  contact: "contactName",
  "contact name": "contactName",
  person: "contactName",
  "full name": "contactName",
  email: "email",
  "e-mail": "email",
  "email address": "email",
  phone: "phone",
  "phone number": "phone",
  mobile: "phone",
  source: "source",
  "where collected": "source",
  approach: "approach",
  notes: "notes",
  note: "notes",
};

/** Turns CSV text into rows ready to save, with a reason for each one left out. */
export function readOutreachCsv(input: string, existingEmails: Set<string>) {
  const [header, ...lines] = parseCsv(input);
  const fields = (header ?? []).map((cell) => columnNames[cell.trim().toLowerCase()]);
  if (!fields.includes("company") && !fields.includes("contactName")) {
    return {
      rows: [] as OutreachDraft[],
      skipped: [] as string[],
      error: 'The first line must name the columns, for example "Company, Contact, Email, Phone, Source".',
    };
  }
  const rows: OutreachDraft[] = [];
  const skipped: string[] = [];
  const seen = new Set(existingEmails);
  lines.forEach((cells, index) => {
    const raw: Partial<Record<keyof OutreachDraft, string>> = {};
    fields.forEach((field, column) => {
      if (field) raw[field] = cells[column] ?? "";
    });
    if (!raw.company?.trim()) raw.company = raw.contactName;
    const draft = sanitizeOutreach(raw);
    if ("error" in draft) {
      skipped.push(`Line ${index + 2}: ${draft.error}`);
      return;
    }
    const key = draft.email.toLowerCase();
    if (key && seen.has(key)) {
      skipped.push(`Line ${index + 2}: ${draft.email} is already in the list.`);
      return;
    }
    if (key) seen.add(key);
    rows.push(draft);
  });
  return { rows, skipped, error: "" };
}
