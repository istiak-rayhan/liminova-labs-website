"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImageOff, Plus } from "lucide-react";
import { callApi, Dialog, Field, ui, useToast } from "@/components/admin/kit";
import type { CmsProject, MoneyCurrency, ProjectStatus } from "@/lib/cms-types";
import { moneyIn } from "@/lib/finance";
import { statusLabels } from "@/lib/report";

export type ProjectRow = {
  id: string;
  title: string;
  subtitle: string;
  cover: string;
  status: ProjectStatus;
  completion: number;
  nextAction: string;
  openTasks: number;
  published: boolean;
  featured: boolean;
  money?: { contract: number; received: number; currency?: MoneyCurrency };
};

export const statusTone: Record<ProjectStatus, string> = {
  pipeline: "bg-amber-100 text-amber-900",
  ongoing: "bg-blue-100 text-blue-800",
  completed: "bg-emerald-100 text-emerald-900",
};

export default function ProjectList({
  rows: initialRows,
  canManage,
  startFilter,
  startNew,
}: {
  rows: ProjectRow[];
  canManage: boolean;
  startFilter?: ProjectStatus;
  startNew: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState(initialRows);
  const [filter, setFilter] = useState<ProjectStatus | "all">(startFilter ?? "all");
  const [creating, setCreating] = useState(startNew);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const statuses: ProjectStatus[] = canManage
    ? ["pipeline", "ongoing", "completed"]
    : ["ongoing", "completed"];
  const shown = filter === "all" ? rows : rows.filter((row) => row.status === filter);
  const canOrder = canManage && filter === "all" && rows.length > 1;

  async function move(id: string, direction: -1 | 1) {
    setBusy(true);
    const result = await callApi<{ order: string[] }>("/api/cms/projects", "POST", {
      action: "move",
      id,
      direction,
    });
    setBusy(false);
    if (result.error !== null) {
      toast.fail(result.error);
      return;
    }
    const order = result.data.order;
    setRows((current) =>
      [...current].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)),
    );
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await callApi<CmsProject>("/api/cms/projects", "POST", {
      action: "create",
      title,
    });
    if (result.error !== null) {
      setBusy(false);
      toast.fail(result.error);
      return;
    }
    router.push(`/admin/projects/${encodeURIComponent(result.data.id)}`);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Filter by status" className="mr-auto flex flex-wrap gap-2">
          {(["all", ...statuses] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ${
                filter === item
                  ? "bg-ink text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {item === "all" ? "All" : statusLabels[item]}
              <span className={filter === item ? "text-slate-300" : "text-slate-500"}>
                {item === "all" ? rows.length : rows.filter((row) => row.status === item).length}
              </span>
            </button>
          ))}
        </div>
        {canManage ? (
          <button type="button" onClick={() => setCreating(true)} className={ui.dark}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            New project
          </button>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className={ui.heading}>No projects here</p>
          <p className="mx-auto mt-2 max-w-md text-[0.95rem] text-slate-600">
            {canManage
              ? "Add one, or turn a lead into a project from the Leads board."
              : "Projects appear here once leadership puts you on them."}
          </p>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-3xl border border-slate-200 bg-white">
          <table className={`w-full text-[0.95rem] ${canManage ? "min-w-[60rem]" : "min-w-[40rem]"}`}>
            <thead className="border-b border-slate-200 text-left text-sm text-slate-600">
              <tr>
                {[
                  "Project",
                  "Status",
                  "Progress",
                  "Next step",
                  ...(canManage ? ["Received"] : []),
                  "Website",
                ].map((heading) => (
                  <th key={heading} scope="col" className="px-5 py-3.5 font-medium">
                    {heading}
                  </th>
                ))}
                {canOrder ? (
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Order
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {shown.map((row, index) => {
                const href = `/admin/projects/${encodeURIComponent(row.id)}`;
                return (
                  <tr key={row.id} className="border-t border-slate-100 first:border-t-0 hover:bg-slate-50">
                    <th scope="row" className="px-5 py-3 text-left font-normal">
                      <Link href={href} className="group flex items-center gap-3.5">
                        <span className="relative flex h-12 w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                          {row.cover ? (
                            <Image
                              src={row.cover}
                              alt=""
                              fill
                              sizes="72px"
                              className="object-cover object-top"
                            />
                          ) : (
                            <ImageOff aria-hidden="true" className="h-4 w-4 text-slate-400" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink group-hover:underline">
                            {row.title}
                          </span>
                          <span className="block text-sm text-slate-600">{row.subtitle}</span>
                        </span>
                      </Link>
                    </th>
                    <td className="px-5 py-3">
                      <span
                        className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium ${statusTone[row.status]}`}
                      >
                        {statusLabels[row.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-2.5">
                        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                          <span
                            className="block h-full rounded-full bg-brand"
                            style={{ width: `${row.completion}%` }}
                          />
                        </span>
                        <span className="text-sm tabular-nums text-slate-700">{row.completion}%</span>
                      </span>
                    </td>
                    <td className="max-w-[16rem] px-5 py-3 text-slate-700">
                      <span className="line-clamp-2">{row.nextAction || "—"}</span>
                      {row.openTasks ? (
                        <span className="block text-sm text-slate-500">
                          {row.openTasks} open {row.openTasks === 1 ? "task" : "tasks"}
                        </span>
                      ) : null}
                    </td>
                    {row.money ? (
                      <td className="whitespace-nowrap px-5 py-3 tabular-nums">
                        <span className="block font-medium text-ink">
                          {moneyIn(row.money.received, row.money.currency)}
                        </span>
                        <span className="block text-sm text-slate-600">
                          {row.money.contract
                            ? `of ${moneyIn(row.money.contract, row.money.currency)}`
                            : "No contract value"}
                        </span>
                      </td>
                    ) : null}
                    <td className="px-5 py-3 text-slate-700">
                      {row.published ? (row.featured ? "Featured" : "Shown") : "Hidden"}
                    </td>
                    {canOrder ? (
                      <td className="px-5 py-3">
                        <span className="flex gap-1">
                          <button
                            type="button"
                            aria-label={`Move ${row.title} up`}
                            disabled={busy || index === 0}
                            onClick={() => void move(row.id, -1)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-200 disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${row.title} down`}
                            disabled={busy || index === shown.length - 1}
                            onClick={() => void move(row.id, 1)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-200 disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                        </span>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {canOrder ? (
        <p className="text-sm text-slate-600">
          The website shows projects in this order, with featured ones first.
        </p>
      ) : null}

      {creating ? (
        <Dialog title="New project" onClose={() => setCreating(false)}>
          <form onSubmit={create} className="flex flex-col gap-4">
            <Field
              label="Project name"
              hint="It starts in the pipeline and stays off the website until you publish it."
            >
              <input
                required
                maxLength={160}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={`${ui.input} h-11`}
              />
            </Field>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setCreating(false)} className={ui.light}>
                Cancel
              </button>
              <button type="submit" disabled={busy || !title.trim()} className={ui.dark}>
                {busy ? "Creating…" : "Create project"}
              </button>
            </div>
          </form>
        </Dialog>
      ) : null}
      {toast.view}
    </div>
  );
}
