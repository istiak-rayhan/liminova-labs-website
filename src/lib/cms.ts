import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { getCmsStore, getStoreForSite, mutate } from "@/lib/cms-store";
import type {
  CmsInvestment,
  CmsLead,
  CmsOutreach,
  CmsOverhead,
  CmsPayout,
  CmsProject,
  CmsStore,
  CmsTeamMember,
  LeadEmail,
  MailTemplate,
  ProjectReceipt,
  PublicTeamMember,
  TrashEntry,
} from "@/lib/cms-types";
import { defaultMailTemplates } from "@/lib/mail-templates";
import type { OutreachDraft } from "@/lib/outreach";
import { uniqueSlug } from "@/lib/slug";
import type { Project } from "@/data/projects";

export { getCmsStore, StoreUnavailableError } from "@/lib/cms-store";

const stamp = () => new Date().toISOString();
const newId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function toTrash(store: CmsStore, entry: Omit<TrashEntry, "id" | "deletedAt">) {
  store.trash = [{ ...entry, id: newId("trash"), deletedAt: stamp() }, ...(store.trash ?? [])];
}

/** Adds a line to a project's history. */
function note(store: CmsStore, projectId: string, by: string, text: string) {
  store.activity = [
    { id: newId("act"), at: stamp(), by, projectId, text },
    ...(store.activity ?? []),
  ];
}

// ---------------------------------------------------------------- public site

function refreshPublic(...slugs: string[]) {
  revalidatePath("/");
  revalidatePath("/portfolio");
  revalidatePath("/sitemap.xml");
  for (const slug of slugs) revalidatePath(`/portfolio/${slug}`);
}

export function cmsProjectToPublic(project: CmsProject): Project {
  return {
    slug: project.slug,
    title: project.title,
    clientLine: project.clientLine,
    category: project.category,
    industry: project.industry,
    year: project.year,
    featured: project.featured,
    summary: project.summary,
    challenge: project.challenge,
    approach: project.approach,
    outcome: project.outcome,
    role: project.role,
    before: project.before || undefined,
    after: project.after || undefined,
    metrics: project.metrics,
    tech: project.tech,
    images: project.images.length ? project.images : ["/projects/bfrench1.jpg"],
    liveUrl: project.liveUrl || undefined,
    proofLine: project.proofLine || undefined,
    tint: project.tint,
    imageInfo: project.imageInfo,
  };
}

export async function getPublishedProjects(): Promise<Project[]> {
  await connection();
  const store = await getStoreForSite();
  return store.projects
    .filter((project) => project.published)
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .map(cmsProjectToPublic);
}

export async function getPublishedProject(slug: string) {
  const projects = await getPublishedProjects();
  return projects.find((project) => project.slug === slug) ?? null;
}

// ---------------------------------------------------------------- projects

/** Removes everything only leadership may see. */
export function withoutCommercial<T extends CmsProject>(project: T): T {
  return {
    ...project,
    company: "",
    quotation: "",
    finalizedValue: undefined,
    dealValue: undefined,
    monthlyValue: undefined,
    valueCurrency: undefined,
    phases: [],
    receipts: [],
    shares: [],
  };
}

export async function createProject(title: string, by: string) {
  return mutate((store) => {
    const taken = new Set(store.projects.map((project) => project.slug));
    const project: CmsProject = { ...blankProject(title), slug: uniqueSlug(title, taken) };
    store.projects.unshift(project);
    note(store, project.id, by, "Created the project");
    return project;
  });
}

function blankProject(title: string): CmsProject {
  const at = stamp();
  return {
    id: newId("proj"),
    slug: "",
    title,
    clientLine: "",
    category: "",
    industry: "",
    year: at.slice(0, 4),
    featured: false,
    status: "pipeline",
    published: false,
    summary: "",
    challenge: "",
    approach: "",
    outcome: "",
    role: "",
    quotation: "",
    company: "",
    phases: [],
    receipts: [],
    shares: [],
    nextAction: "",
    tasks: [],
    timeline: "",
    partners: [],
    metrics: [],
    tech: [],
    images: [],
    updatedAt: at,
  };
}

/** Applies only the given fields, so two people can work on different parts. */
export async function patchProject(
  id: string,
  patch: Partial<CmsProject>,
  by: string,
  text: string,
) {
  let previousSlug = "";
  const saved = await mutate((store) => {
    const index = store.projects.findIndex((project) => project.id === id);
    if (index < 0) return null;
    const current = store.projects[index];
    previousSlug = current.slug;
    const next: CmsProject = { ...current, ...patch, id, updatedAt: stamp() };
    if (patch.slug !== undefined) {
      const others = store.projects.filter((project) => project.id !== id);
      next.slug = uniqueSlug(patch.slug || next.title, new Set(others.map((item) => item.slug)));
    }
    store.projects[index] = next;
    note(store, id, by, text);
    return next;
  });
  if (saved) refreshPublic(saved.slug, previousSlug);
  return saved;
}

/** Changes the display order, which is also the order on the website. */
export async function moveProject(id: string, direction: -1 | 1) {
  const order = await mutate((store) => {
    const index = store.projects.findIndex((project) => project.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= store.projects.length) return null;
    const [item] = store.projects.splice(index, 1);
    store.projects.splice(target, 0, item);
    return store.projects.map((project) => project.id);
  });
  if (order) refreshPublic();
  return order;
}

export async function deleteProject(id: string, by: string) {
  const removed = await mutate((store) => {
    const project = store.projects.find((item) => item.id === id);
    if (!project) return null;
    const payouts = store.payouts.filter((payout) => payout.projectId === id);
    store.projects = store.projects.filter((item) => item.id !== id);
    store.payouts = store.payouts.filter((payout) => payout.projectId !== id);
    toTrash(store, { kind: "project", label: project.title, deletedBy: by, item: project, payouts });
    return project;
  });
  if (removed) refreshPublic(removed.slug);
  return removed;
}

// ---------------------------------------------------------------- people

export function toPublicTeamMember(member: CmsTeamMember): PublicTeamMember {
  const { passwordHash, inviteHash, ...rest } = member;
  return {
    ...rest,
    hasLogin: Boolean(member.email && passwordHash),
    invited: Boolean(inviteHash && (member.inviteExpiresAt ?? "") > stamp()),
  };
}

/** Changes only the given fields. With `create`, adds the person if they are new. */
export async function saveTeamMember(
  id: string,
  patch: Partial<Omit<CmsTeamMember, "id">>,
  create = false,
) {
  return mutate((store) => {
    const index = store.team.findIndex((member) => member.id === id);
    if (index < 0 && !create) return null;
    const base: CmsTeamMember = store.team[index] ?? {
      id,
      name: "",
      role: "developer",
      title: "",
      focus: "",
      active: true,
      updatedAt: stamp(),
    };
    const next: CmsTeamMember = { ...base, ...patch, id, updatedAt: stamp() };
    if (index >= 0) store.team[index] = next;
    else store.team.unshift(next);
    return next;
  });
}

/** Uses up a one-time link. Null means the link is no longer good. */
export async function redeemInvite(inviteHash: string, passwordHash: string) {
  return mutate((store) => {
    const member = store.team.find(
      (item) =>
        item.active && item.inviteHash === inviteHash && (item.inviteExpiresAt ?? "") > stamp(),
    );
    if (!member) return null;
    const at = stamp();
    Object.assign(member, {
      passwordHash,
      inviteHash: undefined,
      inviteExpiresAt: undefined,
      sessionsFrom: at,
      lastLoginAt: at,
      updatedAt: at,
    });
    return member;
  });
}

export async function deleteTeamMember(id: string, by: string) {
  return mutate((store) => {
    const member = store.team.find((item) => item.id === id);
    if (!member) return null;
    store.team = store.team.filter((item) => item.id !== id);
    // A restored person gets a new invite; the old login does not come back.
    const item = { ...member };
    delete item.passwordHash;
    delete item.inviteHash;
    delete item.inviteExpiresAt;
    toTrash(store, { kind: "member", label: member.name, deletedBy: by, item });
    return member;
  });
}

export async function setMemberDefaultShare(memberId: string, percent: number) {
  return saveTeamMember(memberId, { defaultShare: percent });
}

// ---------------------------------------------------------------- leads

type NewLead = Omit<CmsLead, "id" | "notes" | "createdAt" | "updatedAt" | "stage">;

function leadFrom(input: NewLead, stage: CmsLead["stage"], notes = ""): CmsLead {
  const at = stamp();
  return { ...input, id: newId("lead"), stage, notes, createdAt: at, updatedAt: at };
}

export async function createLead(input: NewLead) {
  return mutate((store) => {
    const lead = leadFrom(input, "new");
    store.leads.unshift(lead);
    return lead;
  });
}

/** Holds a consultation time. Null means someone else already has it. */
export async function createBooking(slotId: string, input: NewLead) {
  return mutate((store) => {
    const taken = store.leads.some(
      (lead) => lead.message.includes(`Slot-Id: ${slotId}`) && lead.stage !== "lost",
    );
    if (taken) return null;
    const lead = leadFrom(input, "call");
    store.leads.unshift(lead);
    return lead;
  });
}

export async function updateLead(id: string, patch: Partial<Pick<CmsLead, "stage" | "notes">>) {
  return mutate((store) => {
    const lead = store.leads.find((item) => item.id === id);
    if (!lead) return null;
    return Object.assign(lead, patch, { updatedAt: stamp() });
  });
}

export async function deleteLead(id: string, by: string) {
  return mutate((store) => {
    const lead = store.leads.find((item) => item.id === id);
    if (!lead) return null;
    store.leads = store.leads.filter((item) => item.id !== id);
    const label = [lead.name, lead.company].filter(Boolean).join(", ");
    toTrash(store, { kind: "lead", label, deletedBy: by, item: lead });
    return lead;
  });
}

/** Records an email sent to a lead. A new lead moves to "contacted". */
export async function addLeadEmail(leadId: string, email: Omit<LeadEmail, "id">) {
  return mutate((store) => {
    const lead = store.leads.find((item) => item.id === leadId);
    if (!lead) return null;
    if (lead.stage === "new") lead.stage = "contacted";
    lead.emails = [{ ...email, id: newId("mail") }, ...(lead.emails ?? [])];
    lead.updatedAt = stamp();
    return lead;
  });
}

/** Starts a pipeline project from a lead and marks the lead won. */
export async function convertLeadToProject(leadId: string, by: string) {
  return mutate((store) => {
    const lead = store.leads.find((item) => item.id === leadId);
    if (!lead) return null;
    const title = lead.company.trim() || lead.name;
    const project: CmsProject = {
      ...blankProject(title),
      slug: uniqueSlug(title, new Set(store.projects.map((item) => item.slug))),
      category: lead.projectType,
      company: lead.company,
      nextAction: "Agree the scope and the contract value",
      quotation: [
        `Contact: ${lead.name} <${lead.email}>`,
        `Budget: ${lead.budget}`,
        `Timeline: ${lead.timeline}`,
        "",
        lead.message,
        ...(lead.notes.trim() ? ["", `Notes: ${lead.notes.trim()}`] : []),
      ].join("\n"),
    };
    store.projects.unshift(project);
    lead.stage = "won";
    lead.updatedAt = stamp();
    note(store, project.id, by, `Created from the lead ${lead.name}`);
    return { project, lead };
  });
}

// ---------------------------------------------------------------- cold outreach

export async function createOutreach(inputs: OutreachDraft[]) {
  return mutate((store) => {
    const at = stamp();
    const created = inputs.map<CmsOutreach>((input) => ({
      ...input,
      id: newId("out"),
      createdAt: at,
      updatedAt: at,
    }));
    store.outreach.unshift(...created);
    return created;
  });
}

export async function updateOutreach(id: string, input: Partial<OutreachDraft>) {
  return mutate((store) => {
    const row = store.outreach.find((item) => item.id === id);
    if (!row) return null;
    return Object.assign(row, input, { updatedAt: stamp() });
  });
}

/** Records an email and ticks off the first, then the second mailing. */
export async function addOutreachEmail(id: string, email: Omit<LeadEmail, "id">, today: string) {
  return mutate((store) => {
    const row = store.outreach.find((item) => item.id === id);
    if (!row) return null;
    if (!row.firstMailSent) {
      row.firstMailSent = true;
      row.firstMailDate = today;
    } else if (!row.secondMailSent) {
      row.secondMailSent = true;
      row.secondMailDate = today;
    }
    row.followUpDate = "";
    row.emails = [{ ...email, id: newId("mail") }, ...(row.emails ?? [])];
    row.updatedAt = stamp();
    return row;
  });
}

/** Moves a cold lead to the Leads board and marks it converted. */
export async function convertOutreachToLead(id: string) {
  return mutate((store) => {
    const row = store.outreach.find((item) => item.id === id);
    if (!row) return null;
    const notes = [
      row.source ? `Source: ${row.source}` : "",
      row.phone ? `Phone: ${row.phone}` : "",
      row.notes,
    ];
    const lead = leadFrom(
      {
        name: row.contactName || row.company,
        email: row.email,
        company: row.company,
        projectType: "Not sure yet",
        budget: "Exploring",
        timeline: "Exploring",
        message: row.approach || "Came from cold outreach.",
        emails: row.emails,
      },
      "contacted",
      notes.filter(Boolean).join("\n"),
    );
    store.leads.unshift(lead);
    Object.assign(row, {
      responded: true,
      aligned: true,
      converted: true,
      wasted: false,
      followUpDate: "",
      updatedAt: stamp(),
    });
    return { row, lead };
  });
}

export async function deleteOutreach(id: string, by: string) {
  return mutate((store) => {
    const row = store.outreach.find((item) => item.id === id);
    if (!row) return null;
    store.outreach = store.outreach.filter((item) => item.id !== id);
    toTrash(store, { kind: "outreach", label: row.company, deletedBy: by, item: row });
    return row;
  });
}

// ---------------------------------------------------------------- treasury

export async function addInvestment(input: Omit<CmsInvestment, "id">) {
  return mutate((store) => {
    const item: CmsInvestment = { ...input, id: newId("inv") };
    store.investments.unshift(item);
    return item;
  });
}

export async function updateInvestment(id: string, input: Omit<CmsInvestment, "id">) {
  return mutate((store) => {
    const index = store.investments.findIndex((item) => item.id === id);
    if (index < 0) return null;
    store.investments[index] = { ...input, id };
    return store.investments[index];
  });
}

export async function deleteInvestment(id: string, by: string) {
  return mutate((store) => {
    const item = store.investments.find((entry) => entry.id === id);
    if (!item) return null;
    store.investments = store.investments.filter((entry) => entry.id !== id);
    toTrash(store, {
      kind: "investment",
      label: `${item.section}, ${item.date}`,
      deletedBy: by,
      item,
    });
    return item;
  });
}

/**
 * Saves a payout after `check` passes on the very version being saved, so two
 * payouts entered at once cannot together exceed what is due.
 */
export async function savePayout(
  input: Omit<CmsPayout, "id">,
  by: string,
  check: (store: CmsStore) => string | null,
  id?: string,
): Promise<CmsPayout | { error: string }> {
  let problem: string | null = null;
  const saved = await mutate((store) => {
    problem = check(store);
    if (problem) return null;
    const index = id ? store.payouts.findIndex((item) => item.id === id) : -1;
    if (id && index < 0) {
      problem = "Payout not found.";
      return null;
    }
    const item: CmsPayout = { ...input, id: id ?? newId("pay") };
    if (index >= 0) store.payouts[index] = item;
    else store.payouts.unshift(item);
    note(store, item.projectId, by, id ? "Changed a payout" : "Recorded a payout");
    return item;
  });
  return saved ?? { error: problem ?? "Could not save the payout." };
}

export async function deletePayout(id: string, by: string) {
  return mutate((store) => {
    const item = store.payouts.find((entry) => entry.id === id);
    if (!item) return null;
    store.payouts = store.payouts.filter((entry) => entry.id !== id);
    const who = store.team.find((member) => member.id === item.memberId)?.name ?? "Payout";
    toTrash(store, { kind: "payout", label: `${who}, ${item.date}`, deletedBy: by, item });
    note(store, item.projectId, by, "Deleted a payout");
    return item;
  });
}

export async function saveTreasury(settings: CmsStore["treasury"]) {
  return mutate((store) => {
    store.treasury = settings;
    return true;
  });
}

export async function addOverhead(input: Omit<CmsOverhead, "id">) {
  return mutate((store) => {
    const item: CmsOverhead = { ...input, id: newId("oh") };
    store.overhead = [item, ...(store.overhead ?? [])];
    return item;
  });
}

export async function updateOverhead(id: string, input: Omit<CmsOverhead, "id">) {
  return mutate((store) => {
    const overhead = store.overhead ?? [];
    const index = overhead.findIndex((item) => item.id === id);
    if (index < 0) return null;
    overhead[index] = { ...input, id };
    return overhead[index];
  });
}

export async function deleteOverhead(id: string, by: string) {
  return mutate((store) => {
    const item = (store.overhead ?? []).find((entry) => entry.id === id);
    if (!item) return null;
    store.overhead = (store.overhead ?? []).filter((entry) => entry.id !== id);
    toTrash(store, { kind: "overhead", label: item.name, deletedBy: by, item });
    return item;
  });
}

type Books = Pick<
  CmsProject,
  "company" | "billing" | "valueCurrency" | "finalizedValue" | "monthlyValue" | "completion"
>;

export async function updateProjectBooks(projectId: string, patch: Partial<Books>, by: string) {
  return mutate((store) => {
    const project = store.projects.find((item) => item.id === projectId);
    if (!project) return null;
    Object.assign(project, patch, {
      dealValue: patch.finalizedValue ?? project.finalizedValue,
      updatedAt: stamp(),
    });
    note(store, projectId, by, "Updated the contract");
    return project;
  });
}

export async function addProjectReceipt(
  projectId: string,
  input: Omit<ProjectReceipt, "id">,
  by: string,
) {
  return mutate((store) => {
    const project = store.projects.find((item) => item.id === projectId);
    if (!project) return null;
    const receipt: ProjectReceipt = { ...input, id: newId("rcpt") };
    project.receipts = [receipt, ...(project.receipts ?? [])];
    project.updatedAt = stamp();
    note(store, projectId, by, "Recorded money received");
    return receipt;
  });
}

export async function deleteProjectReceipt(projectId: string, receiptId: string, by: string) {
  return mutate((store) => {
    const project = store.projects.find((item) => item.id === projectId);
    const receipt = project?.receipts?.find((item) => item.id === receiptId);
    if (!project || !receipt) return null;
    project.receipts = (project.receipts ?? []).filter((item) => item.id !== receiptId);
    project.updatedAt = stamp();
    toTrash(store, {
      kind: "receipt",
      label: `${project.title}, ${receipt.date}`,
      deletedBy: by,
      item: receipt,
      projectId,
    });
    note(store, projectId, by, "Deleted a receipt");
    return receipt;
  });
}

export async function setProjectShare(
  projectId: string,
  memberId: string,
  percent: number,
  by: string,
) {
  return mutate((store) => {
    const project = store.projects.find((item) => item.id === projectId);
    if (!project) return null;
    project.shares = (project.shares ?? []).filter((share) => share.memberId !== memberId);
    if (percent > 0) project.shares.push({ memberId, percent });
    project.updatedAt = stamp();
    const who = store.team.find((member) => member.id === memberId)?.name ?? "a teammate";
    note(store, projectId, by, percent > 0 ? `Set the share for ${who}` : `Removed ${who}`);
    return project;
  });
}

// ---------------------------------------------------------------- mail templates

export async function getMailTemplates(): Promise<MailTemplate[]> {
  const store = await getCmsStore();
  return store.mailTemplates?.length ? store.mailTemplates : defaultMailTemplates();
}

export async function upsertMailTemplate(input: {
  id?: string;
  name: string;
  subject: string;
  body: string;
}) {
  return mutate((store) => {
    const list = store.mailTemplates?.length ? store.mailTemplates : defaultMailTemplates();
    const saved: MailTemplate = { ...input, id: input.id || newId("tpl"), updatedAt: stamp() };
    const index = list.findIndex((item) => item.id === saved.id);
    if (index >= 0) list[index] = saved;
    else list.push(saved);
    store.mailTemplates = list;
    return saved;
  });
}

export async function deleteMailTemplate(id: string) {
  return mutate((store) => {
    const list = store.mailTemplates?.length ? store.mailTemplates : defaultMailTemplates();
    store.mailTemplates = list.filter((item) => item.id !== id);
    return true;
  });
}

// ---------------------------------------------------------------- recently deleted

/** Puts a deleted record back. Returns an error message, or null when it worked. */
export async function restoreFromTrash(entryId: string, by: string): Promise<string | null> {
  let problem: string | null = null;
  let slug = "";
  await mutate((store) => {
    problem = null;
    slug = "";
    const entry = (store.trash ?? []).find((item) => item.id === entryId);
    if (!entry) {
      problem = "That item is no longer in the list.";
      return null;
    }
    switch (entry.kind) {
      case "lead":
        store.leads.unshift(entry.item as CmsLead);
        break;
      case "outreach":
        store.outreach.unshift(entry.item as CmsOutreach);
        break;
      case "member":
        store.team.push(entry.item as CmsTeamMember);
        break;
      case "payout":
        store.payouts.unshift(entry.item as CmsPayout);
        break;
      case "overhead":
        store.overhead = [entry.item as CmsOverhead, ...(store.overhead ?? [])];
        break;
      case "investment":
        store.investments.unshift(entry.item as CmsInvestment);
        break;
      case "project": {
        const project = entry.item as CmsProject;
        project.slug = uniqueSlug(project.slug, new Set(store.projects.map((item) => item.slug)));
        slug = project.slug;
        store.projects.unshift(project);
        store.payouts.unshift(...(entry.payouts ?? []));
        note(store, project.id, by, "Restored the project");
        break;
      }
      case "receipt": {
        const project = store.projects.find((item) => item.id === entry.projectId);
        if (!project) {
          problem = "Restore the project first, then this receipt.";
          return null;
        }
        project.receipts = [entry.item as ProjectReceipt, ...(project.receipts ?? [])];
        note(store, project.id, by, "Restored a receipt");
        break;
      }
    }
    store.trash = (store.trash ?? []).filter((item) => item.id !== entryId);
    return true;
  });
  if (slug) refreshPublic(slug);
  return problem;
}
