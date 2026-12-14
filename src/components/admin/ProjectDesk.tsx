"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Plus, X } from "lucide-react";
import { callApi, DeleteButton, Field, ui, useToast } from "@/components/admin/kit";
import { SaveBar, useDraft, type SaveSection, type Section } from "@/components/admin/ProjectDraft";
import ProjectMoney, { type MoneyProps } from "@/components/admin/ProjectMoney";
import ProjectWebsite from "@/components/admin/ProjectWebsite";
import { statusTone } from "@/components/admin/ProjectList";
import type { ActivityEntry, CmsProject, ProjectStatus, ProjectTask } from "@/lib/cms-types";
import type { ProjectCapability } from "@/lib/project-view";
import { statusLabels } from "@/lib/report";

type Tab = "overview" | "money" | "website" | "activity";

/** Asks before a link or a closed tab throws away typed changes. */
function useLeaveWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!window.confirm("You have changes that are not saved. Leave this page?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

export default function ProjectDesk({
  initialProject,
  capability,
  startTab,
  money,
  activity,
}: {
  initialProject: CmsProject;
  capability: ProjectCapability;
  startTab?: string;
  money?: Omit<MoneyProps, "project" | "save" | "onProject" | "onDirty" | "toast">;
  activity: ActivityEntry[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [project, setProject] = useState(initialProject);
  const manage = capability === "manage";
  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    ...(manage ? [{ id: "money" as const, label: "Money" }] : []),
    ...(manage || capability === "delivery" ? [{ id: "website" as const, label: "Website" }] : []),
    ...(manage ? [{ id: "activity" as const, label: "Activity" }] : []),
  ];
  const [tab, setTab] = useState<Tab>(tabs.find((item) => item.id === startTab)?.id ?? "overview");
  const [dirty, setDirty] = useState<Record<Section, boolean>>({
    overview: false,
    money: false,
    website: false,
  });
  const anyDirty = dirty.overview || dirty.money || dirty.website;
  useLeaveWarning(anyDirty);

  const report = (section: Section) => (value: boolean) =>
    setDirty((current) => (current[section] === value ? current : { ...current, [section]: value }));

  const save: SaveSection = async (section, fields) => {
    const result = await callApi<CmsProject>("/api/cms/projects", "POST", {
      id: project.id,
      section,
      fields,
    });
    if (result.error !== null) {
      toast.fail(result.error);
      return null;
    }
    setProject(result.data);
    toast.ok("Saved.");
    router.refresh();
    return result.data;
  };

  function open(next: Tab) {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link
          href="/admin/projects"
          className="inline-flex min-h-9 items-center gap-1.5 self-start text-[0.95rem] font-medium text-slate-600 hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          All projects
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            {project.title}
          </h1>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium ${statusTone[project.status]}`}
          >
            {statusLabels[project.status]}
          </span>
          {project.published ? (
            <a
              href={`/portfolio/${project.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 text-[0.95rem] font-medium text-brand hover:underline"
            >
              View on the website
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          ) : null}
        </div>
      </div>

      {tabs.length > 1 ? (
        <div role="tablist" aria-label="Project" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
          {tabs.map((item) => (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={`panel-${item.id}`}
              onClick={() => open(item.id)}
              className={`inline-flex h-11 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-[0.95rem] font-medium ${
                tab === item.id
                  ? "border-brand text-ink"
                  : "border-transparent text-slate-600 hover:text-ink"
              }`}
            >
              {item.label}
              {item.id !== "activity" && dirty[item.id] ? (
                <span className="h-2 w-2 rounded-full bg-amber-500">
                  <span className="sr-only">not saved</span>
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {/* Every tab stays mounted, so switching never loses typed changes. */}
      {tabs.map((item) => (
        <div
          key={item.id}
          id={`panel-${item.id}`}
          role={tabs.length > 1 ? "tabpanel" : undefined}
          aria-labelledby={tabs.length > 1 ? `tab-${item.id}` : undefined}
          hidden={tab !== item.id}
        >
          {item.id === "overview" ? (
            <Overview
              project={project}
              capability={capability}
              save={save}
              onDirty={report("overview")}
              onDelete={async () => {
                const result = await callApi(
                  `/api/cms/projects?id=${encodeURIComponent(project.id)}`,
                  "DELETE",
                );
                if (result.error !== null) {
                  toast.fail(result.error);
                  return;
                }
                router.push("/admin/projects");
                router.refresh();
              }}
            />
          ) : item.id === "money" && money ? (
            <ProjectMoney
              {...money}
              project={project}
              save={save}
              onProject={setProject}
              onDirty={report("money")}
              toast={toast}
            />
          ) : item.id === "website" ? (
            <ProjectWebsite
              project={project}
              save={save}
              onDirty={report("website")}
              onError={toast.fail}
            />
          ) : item.id === "activity" ? (
            <Activity entries={activity} />
          ) : null}
        </div>
      ))}
      {toast.view}
    </div>
  );
}

const overviewOf = (project: CmsProject) => ({
  title: project.title,
  status: project.status,
  completion: project.completion ?? 0,
  timeline: project.timeline,
  partners: project.partners.join(", "),
  nextAction: project.nextAction ?? "",
  tasks: (project.tasks ?? []).map(({ id, title, done }) => ({ id, title, done })),
});

function Overview({
  project,
  capability,
  save,
  onDirty,
  onDelete,
}: {
  project: CmsProject;
  capability: ProjectCapability;
  save: SaveSection;
  onDirty: (dirty: boolean) => void;
  onDelete: () => Promise<void>;
}) {
  const saved = overviewOf(project);
  const { draft, setDraft, set, dirty } = useDraft(saved, onDirty);
  const [busy, setBusy] = useState(false);
  const details = capability === "manage" || capability === "delivery";
  const editable = capability !== "view";
  const statuses: ProjectStatus[] =
    capability === "manage" ? ["pipeline", "ongoing", "completed"] : ["ongoing", "completed"];

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const result = await save("overview", {
          ...draft,
          partners: draft.partners.split(","),
        });
        if (result) setDraft(overviewOf(result));
        setBusy(false);
      }}
      className="flex flex-col gap-5"
    >
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section className={`${ui.card} flex flex-col gap-4`}>
          <h2 className={ui.heading}>Work</h2>
          <Field label="Next step">
            <input
              value={draft.nextAction}
              disabled={!editable}
              onChange={(event) => set("nextAction", event.target.value)}
              placeholder="Send the scope note"
              className={`${ui.input} h-11`}
            />
          </Field>
          <Tasks
            tasks={draft.tasks}
            editable={editable}
            onChange={(tasks) => set("tasks", tasks)}
          />
        </section>

        <section className={`${ui.card} flex flex-col gap-4`}>
          <h2 className={ui.heading}>Details</h2>
          {details ? (
            <>
              <Field label="Project name">
                <input
                  required
                  value={draft.title}
                  onChange={(event) => set("title", event.target.value)}
                  className={`${ui.input} h-11`}
                />
              </Field>
              <Field label="Status">
                <select
                  value={draft.status}
                  onChange={(event) => set("status", event.target.value as ProjectStatus)}
                  className={`${ui.input} h-11`}
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {statusLabels[status]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={`Progress: ${draft.completion}%`}>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={draft.completion}
                  onChange={(event) => set("completion", Number(event.target.value))}
                  className="h-11 w-full accent-emerald-700"
                />
              </Field>
              <Field label="Timeline">
                <input
                  value={draft.timeline}
                  onChange={(event) => set("timeline", event.target.value)}
                  placeholder="March to June 2026"
                  className={`${ui.input} h-11`}
                />
              </Field>
              <Field label="Outside partners" hint="Separate names with commas.">
                <input
                  value={draft.partners}
                  onChange={(event) => set("partners", event.target.value)}
                  className={`${ui.input} h-11`}
                />
              </Field>
            </>
          ) : (
            <dl className="grid gap-3 text-[0.95rem]">
              {[
                ["Progress", `${draft.completion}%`],
                ["Timeline", draft.timeline || "Not set"],
                ["Outside partners", draft.partners || "None"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="text-right font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>
      <SaveBar dirty={dirty} busy={busy} onReset={() => setDraft(saved)} />
      {capability === "manage" ? (
        <div className="border-t border-slate-200 pt-4">
          <DeleteButton
            label="Delete project"
            question={`Delete ${project.title}, with its receipts and payouts?`}
            onDelete={onDelete}
          />
        </div>
      ) : null}
    </form>
  );
}

function Tasks({
  tasks,
  editable,
  onChange,
}: {
  tasks: ProjectTask[];
  editable: boolean;
  onChange: (tasks: ProjectTask[]) => void;
}) {
  const [title, setTitle] = useState("");
  const add = () => {
    if (!title.trim()) return;
    onChange([...tasks, { id: `task_${crypto.randomUUID().slice(0, 8)}`, title: title.trim(), done: false }]);
    setTitle("");
  };
  const done = tasks.filter((task) => task.done).length;
  return (
    <div className="flex flex-col gap-2">
      <p className={ui.label}>{tasks.length ? `Tasks: ${done} of ${tasks.length} done` : "Tasks"}</p>
      {tasks.length ? (
        <ul className="flex flex-col">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-2 border-b border-slate-100 last:border-b-0">
              <label className="flex min-h-11 flex-1 items-center gap-3 text-[0.95rem]">
                <input
                  type="checkbox"
                  checked={task.done}
                  disabled={!editable}
                  onChange={(event) =>
                    onChange(
                      tasks.map((item) =>
                        item.id === task.id ? { ...item, done: event.target.checked } : item,
                      ),
                    )
                  }
                  className="h-5 w-5 shrink-0 accent-emerald-700"
                />
                <span className={task.done ? "text-slate-500 line-through" : "text-ink"}>
                  {task.title}
                </span>
              </label>
              {editable ? (
                <button
                  type="button"
                  aria-label={`Remove ${task.title}`}
                  onClick={() => onChange(tasks.filter((item) => item.id !== task.id))}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-red-700"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.95rem] text-slate-600">No tasks yet.</p>
      )}
      {editable ? (
        <div className="flex gap-2">
          <input
            aria-label="New task"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
            }}
            placeholder="Add a task"
            className={`${ui.input} h-11`}
          />
          <button type="button" onClick={add} disabled={!title.trim()} className={ui.light}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Activity({ entries }: { entries: ActivityEntry[] }) {
  if (!entries.length) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className={ui.heading}>No changes recorded yet</p>
        <p className="mt-2 text-[0.95rem] text-slate-600">
          From now on, each save shows here with who made it.
        </p>
      </div>
    );
  }
  return (
    <ol className={`${ui.card} flex flex-col`}>
      {entries.map((entry) => (
        <li
          key={entry.id}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-slate-100 py-3 text-[0.95rem] first:pt-0 last:border-b-0 last:pb-0"
        >
          <span className="font-medium text-ink">{entry.text}</span>
          <span className="text-sm text-slate-600">
            {entry.by} ·{" "}
            {new Date(entry.at).toLocaleString("en-GB", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Dhaka",
            })}
          </span>
        </li>
      ))}
    </ol>
  );
}
