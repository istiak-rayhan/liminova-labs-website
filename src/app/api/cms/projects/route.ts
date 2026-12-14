import { NextResponse } from "next/server";
import { canEditDelivery, canEditOwnTasks, canManageProjects } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import {
  createProject,
  deleteProject,
  getCmsStore,
  moveProject,
  patchProject,
  withoutCommercial,
} from "@/lib/cms";
import type { CmsProject, MoneyCurrency, ProjectStatus } from "@/lib/cms-types";
import { projectFrames, projectTints, type ProjectImageInfo } from "@/data/projects";
import { statusLabels } from "@/lib/report";

type Fields = Record<string, unknown>;

const text = (fields: Fields, key: string, max: number) =>
  typeof fields[key] === "string" ? (fields[key] as string).trim().slice(0, max) : undefined;

const list = (value: unknown, max: number, size = 60) =>
  Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
        .map((item) => item.trim().slice(0, size))
        .slice(0, max)
    : undefined;

const amount = (value: unknown) => {
  const number = typeof value === "string" && !value.trim() ? NaN : Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) / 100 : undefined;
};

function defined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
}

function rowId(value: unknown, prefix: string) {
  return typeof value === "string" && value
    ? value.slice(0, 40)
    : `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function overviewPatch(fields: Fields, mayUsePipeline: boolean, tasksOnly: boolean): Partial<CmsProject> {
  const tasks = Array.isArray(fields.tasks)
    ? (fields.tasks as Fields[])
        .filter((task) => typeof task?.title === "string" && (task.title as string).trim())
        .slice(0, 200)
        .map((task) => ({
          id: rowId(task.id, "task"),
          title: String(task.title).trim().slice(0, 300),
          done: task.done === true,
        }))
    : undefined;
  const patch: Partial<CmsProject> = { nextAction: text(fields, "nextAction", 300), tasks };
  if (!tasksOnly) {
    const statuses: ProjectStatus[] = mayUsePipeline
      ? ["pipeline", "ongoing", "completed"]
      : ["ongoing", "completed"];
    const completion = amount(fields.completion);
    Object.assign(patch, {
      title: text(fields, "title", 160) || undefined,
      timeline: text(fields, "timeline", 160),
      partners: list(fields.partners, 20, 120),
      status: statuses.find((status) => status === fields.status),
      completion: completion === undefined ? undefined : Math.min(100, completion),
    });
  }
  return defined(patch);
}

/** Keeps captions and frames only for images that are still on the project. */
function imageInfo(value: unknown, images: string[]) {
  if (!value || typeof value !== "object") return undefined;
  const given = value as Record<string, Fields | undefined>;
  const result: Record<string, ProjectImageInfo> = {};
  for (const src of images) {
    if (!Object.hasOwn(given, src)) continue;
    const item = given[src] ?? {};
    const info = defined({
      caption: text(item, "caption", 160) || undefined,
      frame: projectFrames.find((frame) => frame === item.frame),
    });
    if (Object.keys(info).length) result[src] = info;
  }
  return result;
}

function websitePatch(fields: Fields): Partial<CmsProject> | { error: string } {
  const liveUrl = text(fields, "liveUrl", 400);
  if (liveUrl && !/^https?:\/\//i.test(liveUrl)) {
    return { error: "The live address must start with https://" };
  }
  const images = list(fields.images, 24, 600)?.filter((url) => /^(\/(?!\/)|https:\/\/)/.test(url));
  return defined({
    slug: text(fields, "slug", 120),
    clientLine: text(fields, "clientLine", 200),
    category: text(fields, "category", 80),
    industry: text(fields, "industry", 80),
    year: text(fields, "year", 20),
    role: text(fields, "role", 200),
    summary: text(fields, "summary", 1200),
    challenge: text(fields, "challenge", 4000),
    approach: text(fields, "approach", 4000),
    outcome: text(fields, "outcome", 4000),
    before: text(fields, "before", 1200),
    after: text(fields, "after", 1200),
    tech: list(fields.tech, 24),
    metrics: Array.isArray(fields.metrics)
      ? (fields.metrics as Fields[])
          .map((metric) => ({
            label: String(metric?.label ?? "").trim().slice(0, 80),
            value: String(metric?.value ?? "").trim().slice(0, 40),
          }))
          .filter((metric) => metric.label && metric.value)
          .slice(0, 6)
      : undefined,
    images,
    imageInfo: images ? imageInfo(fields.imageInfo, images) : undefined,
    proofLine: text(fields, "proofLine", 120),
    tint: projectTints.find((tint) => tint === fields.tint),
    liveUrl,
    published: typeof fields.published === "boolean" ? fields.published : undefined,
    featured: typeof fields.featured === "boolean" ? fields.featured : undefined,
  });
}

function moneyPatch(fields: Fields): Partial<CmsProject> {
  const currencies: MoneyCurrency[] = ["BDT", "USD", "EUR"];
  const billing = fields.billing === "retainer" ? "retainer" : "once";
  const finalizedValue = amount(fields.finalizedValue);
  return {
    ...defined({
      company: text(fields, "company", 160),
      quotation: text(fields, "quotation", 8000),
      valueCurrency: currencies.find((currency) => currency === fields.valueCurrency),
      phases: Array.isArray(fields.phases)
        ? (fields.phases as Fields[])
            .filter((phase) => typeof phase?.name === "string" && (phase.name as string).trim())
            .slice(0, 60)
            .map((phase) => ({
              id: rowId(phase.id, "phase"),
              name: String(phase.name).trim().slice(0, 160),
              value: amount(phase.value) ?? 0,
            }))
        : undefined,
    }),
    billing,
    monthlyValue: billing === "retainer" ? (amount(fields.monthlyValue) ?? 0) : 0,
    finalizedValue,
    dealValue: finalizedValue,
  };
}

const denied = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return denied();
  const manage = canManageProjects(session.role);

  try {
    const body = (await request.json()) as Fields;

    if (body.action === "create") {
      if (!manage) return denied();
      const title = text(body, "title", 160);
      if (!title) return bad("Give the project a name.");
      return NextResponse.json(await createProject(title, session.email));
    }

    if (typeof body.id !== "string") return bad("Missing project.");

    if (body.action === "move") {
      if (!manage) return denied();
      const order = await moveProject(body.id, body.direction === -1 ? -1 : 1);
      return order ? NextResponse.json({ order }) : bad("It is already at the end of the list.");
    }

    const store = await getCmsStore();
    const existing = store.projects.find((project) => project.id === body.id);
    if (!existing) return bad("Project not found.", 404);

    const delivery = !manage && canEditDelivery(session.role) && existing.status !== "pipeline";
    const ownTasks =
      !manage &&
      !delivery &&
      canEditOwnTasks(session.role) &&
      existing.status !== "pipeline" &&
      Boolean(existing.shares?.some((share) => share.memberId === session.memberId));

    const fields = (body.fields ?? {}) as Fields;
    let patch: Partial<CmsProject>;
    let line: string;

    if (body.section === "overview" && (manage || delivery || ownTasks)) {
      patch = overviewPatch(fields, manage, ownTasks);
      line =
        patch.status && patch.status !== existing.status
          ? `Moved to ${statusLabels[patch.status]}`
          : "Updated the plan and tasks";
    } else if (body.section === "website" && (manage || delivery)) {
      const result = websitePatch(fields);
      if ("error" in result) return bad(result.error as string);
      patch = result;
      const next = { ...existing, ...patch };
      if (next.published && (!next.summary.trim() || next.images.length === 0)) {
        return bad("Add a summary and at least one image before showing it on the website.");
      }
      line =
        next.published === existing.published
          ? "Updated the website text"
          : next.published
            ? "Published on the website"
            : "Hid it from the website";
    } else if (body.section === "money" && manage) {
      patch = moneyPatch(fields);
      line = "Updated the contract";
    } else {
      return denied();
    }

    const saved = await patchProject(existing.id, patch, session.email, line);
    if (!saved) return bad("Project not found.", 404);
    return NextResponse.json(manage ? saved : withoutCommercial(saved));
  } catch (error) {
    console.error("Project save failed", error);
    return bad("Could not save. Your changes are still on this page, so try again.", 500);
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session || !canManageProjects(session.role)) return denied();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return bad("Missing id.");
  const removed = await deleteProject(id, session.email);
  return removed ? NextResponse.json({ ok: true }) : bad("Project not found.", 404);
}
