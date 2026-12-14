import type { ProjectImageInfo, ProjectTint } from "@/data/projects";

export type ProjectStatus = "pipeline" | "ongoing" | "completed";

export type LeadStage = "new" | "contacted" | "call" | "proposal" | "won" | "lost";

export type ProjectTask = {
  id: string;
  title: string;
  done: boolean;
};

export type ProjectPhase = {
  id: string;
  name: string;
  value: number;
};

export type MoneyCurrency = "BDT" | "USD" | "EUR";

export type ProjectReceipt = {
  id: string;
  amount: number;
  date: string;
  note: string;
  currency?: MoneyCurrency;
  method?: string;
};

export type ProjectShare = {
  memberId: string;
  percent: number;
};

export type CmsPayout = {
  id: string;
  projectId: string;
  memberId: string;
  amount: number;
  date: string;
  note: string;
  currency?: MoneyCurrency;
  method?: string;
};

export type TreasurySettings = {
  usdToBdt: number;
  eurToBdt: number;
  taxPercent: number;
  marketingPercent: number;
  founderPercent: number;
  reservePercent: number;
};

export type OverheadCategory = "Software" | "Hosting" | "Workspace" | "Marketing" | "Other";

export type CmsOverhead = {
  id: string;
  name: string;
  category: OverheadCategory;
  cycle: "monthly" | "once";
  currency: MoneyCurrency;
  amount: number;
  date: string;
  projectId: string;
  active: boolean;
  note: string;
};

export type CmsInvestment = {
  id: string;
  section: string;
  amount: number;
  date: string;
  note: string;
};

export type CmsProject = {
  id: string;
  slug: string;
  title: string;
  clientLine: string;
  category: string;
  industry: string;
  year: string;
  featured: boolean;
  status: ProjectStatus;
  published: boolean;
  summary: string;
  challenge: string;
  approach: string;
  outcome: string;
  role: string;
  before?: string;
  after?: string;
  quotation: string;
  /** Client company. Private. Not shown on the public site. */
  company?: string;
  /** Signed contract value, in valueCurrency. Older rows are USD. */
  finalizedValue?: number;
  /** Currency of the contract and the monthly retainer. */
  valueCurrency?: MoneyCurrency;
  billing?: "once" | "retainer";
  /** Monthly retainer in valueCurrency. */
  monthlyValue?: number;
  /** Delivery completion, 0 to 100. */
  completion?: number;
  /** @deprecated mirror of finalizedValue for older saves */
  dealValue?: number;
  phases?: ProjectPhase[];
  receipts?: ProjectReceipt[];
  shares?: ProjectShare[];
  nextAction?: string;
  tasks?: ProjectTask[];
  timeline: string;
  partners: string[];
  metrics: { label: string; value: string }[];
  tech: string[];
  /** First image is the cover used on listings and case-study hero. */
  images: string[];
  /** One short result shown on cards. Falls back to the summary. */
  proofLine?: string;
  /** Background colour behind the screens. */
  tint?: ProjectTint;
  /** Caption and device frame per image address. */
  imageInfo?: Record<string, ProjectImageInfo>;
  liveUrl?: string;
  updatedAt: string;
};

export type TeamRole = "developer" | "partner" | "operations" | "leadership";

export type CmsTeamMember = {
  id: string;
  name: string;
  role: TeamRole;
  title: string;
  focus: string;
  active: boolean;
  /** Default percent of collected project money. */
  defaultShare?: number;
  /** Login email. Set by leadership. */
  email?: string;
  /** Scrypt hash. Never send this to the browser. */
  passwordHash?: string;
  /** Hash of the one-time link for setting a password. Never sent to the browser. */
  inviteHash?: string;
  inviteExpiresAt?: string;
  /** Sign-ins made before this moment no longer count. */
  sessionsFrom?: string;
  lastLoginAt?: string;
  updatedAt: string;
};

export type PublicTeamMember = Omit<CmsTeamMember, "passwordHash" | "inviteHash"> & {
  hasLogin: boolean;
  invited: boolean;
};

/** An email written in the dashboard and sent to a lead. */
export type LeadEmail = {
  id: string;
  subject: string;
  body: string;
  sentAt: string;
  /** Login email of the person who sent it. */
  sentBy: string;
  /** Name of the template it started from, if any. */
  template?: string;
};

/** A reusable message for replying to leads. Edited in the dashboard. */
export type MailTemplate = {
  id: string;
  name: string;
  subject: string;
  body: string;
  updatedAt: string;
};

export type CmsLead = {
  id: string;
  name: string;
  email: string;
  company: string;
  projectType: string;
  budget: string;
  timeline: string;
  message: string;
  stage: LeadStage;
  notes: string;
  /** Emails sent to this lead from the dashboard, newest first. */
  emails?: LeadEmail[];
  createdAt: string;
  updatedAt: string;
};

/** A collected prospect worked from the leadership outreach desk. */
export type CmsOutreach = {
  id: string;
  company: string;
  contactName: string;
  email: string;
  phone: string;
  source: string;
  /** Private notes: portals, logins, or who can approve. Leadership only. */
  credentials: string;
  approach: string;
  firstMailSent: boolean;
  firstMailDate: string;
  secondMailSent: boolean;
  secondMailDate: string;
  responded: boolean;
  aligned: boolean;
  converted: boolean;
  wasted: boolean;
  notes: string;
  /** Next date to get back to them, YYYY-MM-DD. Empty means the default rule. */
  followUpDate?: string;
  /** Emails sent from the dashboard, newest first. */
  emails?: LeadEmail[];
  createdAt: string;
  updatedAt: string;
};

export type TrashKind =
  | "lead"
  | "outreach"
  | "project"
  | "member"
  | "payout"
  | "receipt"
  | "overhead"
  | "investment";

/** A deleted record, kept for 30 days so it can be put back. */
export type TrashEntry = {
  id: string;
  kind: TrashKind;
  label: string;
  deletedAt: string;
  deletedBy: string;
  item: unknown;
  /** Set for receipts. */
  projectId?: string;
  /** Payouts removed together with a project. */
  payouts?: CmsPayout[];
};

/** One line in a project's history. */
export type ActivityEntry = {
  id: string;
  at: string;
  by: string;
  projectId: string;
  text: string;
};

export type CmsStore = {
  version: 1;
  projects: CmsProject[];
  team: CmsTeamMember[];
  leads: CmsLead[];
  outreach: CmsOutreach[];
  payouts: CmsPayout[];
  investments: CmsInvestment[];
  overhead?: CmsOverhead[];
  treasury?: TreasurySettings;
  /** Saved reply templates. Empty until someone edits the built-in set. */
  mailTemplates?: MailTemplate[];
  trash?: TrashEntry[];
  activity?: ActivityEntry[];
  updatedAt: string;
};
