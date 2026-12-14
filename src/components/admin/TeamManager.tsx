"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Plus } from "lucide-react";
import {
  callApi,
  DeleteButton,
  Dialog,
  Drawer,
  Field,
  ui,
  useToast,
} from "@/components/admin/kit";
import { canView, roleAccess, roleLabels, roleOrder, type DashboardArea } from "@/lib/access";
import type { PublicTeamMember, TeamRole } from "@/lib/cms-types";

type Draft = {
  id?: string;
  name: string;
  title: string;
  role: TeamRole;
  email: string;
  focus: string;
  active: boolean;
};

const blank: Draft = { name: "", title: "", role: "developer", email: "", focus: "", active: true };

const areas: { id: DashboardArea; label: string }[] = [
  { id: "overview", label: "Today" },
  { id: "leads", label: "Leads and mail" },
  { id: "outreach", label: "Cold outreach" },
  { id: "projects", label: "Projects" },
  { id: "business", label: "Treasury" },
  { id: "reports", label: "Reports" },
  { id: "team", label: "People" },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

function status(member: PublicTeamMember) {
  if (!member.active) return { label: "Off", tone: "bg-slate-200 text-slate-700" };
  if (member.hasLogin) return { label: "Can sign in", tone: "bg-emerald-100 text-emerald-900" };
  if (member.invited) return { label: "Invited", tone: "bg-amber-100 text-amber-900" };
  return { label: "No login", tone: "bg-slate-200 text-slate-700" };
}

export default function TeamManager({
  initialTeam,
  ownId,
  projectCounts,
}: {
  initialTeam: PublicTeamMember[];
  ownId?: string;
  projectCounts: Record<string, number>;
}) {
  const router = useRouter();
  const toast = useToast();
  const [team, setTeam] = useState(initialTeam);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ name: string; email: string; url: string; emailed: boolean } | null>(
    null,
  );

  const open = draft?.id ? team.find((member) => member.id === draft.id) : undefined;
  const keep = (saved: PublicTeamMember) =>
    setTeam((current) =>
      current.some((member) => member.id === saved.id)
        ? current.map((member) => (member.id === saved.id ? saved : member))
        : [...current, saved],
    );

  const edit = (member: PublicTeamMember) =>
    setDraft({
      id: member.id,
      name: member.name,
      title: member.title,
      role: member.role,
      email: member.email ?? "",
      focus: member.focus,
      active: member.active,
    });

  async function invite(member: PublicTeamMember) {
    const result = await callApi<{ member: PublicTeamMember; link: string; emailed: boolean }>(
      "/api/cms/team",
      "POST",
      { action: "invite", id: member.id },
    );
    if (result.error !== null) {
      toast.fail(result.error);
      return;
    }
    keep(result.data.member);
    setDraft(null);
    setLink({
      name: member.name,
      email: member.email ?? "",
      url: result.data.link,
      emailed: result.data.emailed,
    });
    router.refresh();
  }

  async function save(thenInvite: boolean) {
    if (!draft) return;
    setBusy(true);
    const result = await callApi<{ member: PublicTeamMember }>("/api/cms/team", "POST", draft);
    if (result.error !== null) {
      setBusy(false);
      toast.fail(result.error);
      return;
    }
    keep(result.data.member);
    if (thenInvite) await invite(result.data.member);
    else {
      setDraft(null);
      toast.ok(`${result.data.member.name} saved.`);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto max-w-2xl text-[0.95rem] text-slate-600">
          Invite people by email and they choose their own password. Turning someone off signs them
          out within seconds.
        </p>
        <button type="button" onClick={() => setDraft(blank)} className={ui.dark}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          Add person
        </button>
      </div>

      <div className="relative overflow-x-auto rounded-3xl border border-slate-200 bg-white">
        <table className="w-full min-w-[46rem] text-[0.95rem]">
          <thead className="border-b border-slate-200 text-left text-sm text-slate-600">
            <tr>
              {["Person", "Role", "Projects", "Login", "Last sign-in"].map((heading) => (
                <th key={heading} scope="col" className="px-5 py-3.5 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {team.map((member) => {
              const state = status(member);
              return (
                <tr
                  key={member.id}
                  onClick={() => edit(member)}
                  className="cursor-pointer border-t border-slate-100 first:border-t-0 hover:bg-slate-50"
                >
                  <th scope="row" className="px-5 py-3 text-left font-normal">
                    <span className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-sm font-semibold text-brand"
                      >
                        {initials(member.name)}
                      </span>
                      <span className="min-w-0">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            edit(member);
                          }}
                          className="block text-left font-semibold text-ink hover:underline"
                        >
                          {member.name}
                        </button>
                        <span className="block text-sm text-slate-600">
                          {[member.title, member.email].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </span>
                  </th>
                  <td className="px-5 py-3 text-slate-700">{roleLabels[member.role]}</td>
                  <td className="px-5 py-3 tabular-nums text-slate-700">
                    {projectCounts[member.id] ?? 0}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium ${state.tone}`}
                    >
                      {state.label}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {member.lastLoginAt
                      ? new Date(member.lastLoginAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className={ui.card}>
        <h2 className={ui.heading}>What each role can open</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-[0.95rem]">
            <thead className="text-left text-sm text-slate-600">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Screen
                </th>
                {roleOrder.map((role) => (
                  <th key={role} scope="col" className="px-3 py-2 font-medium">
                    {roleLabels[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {areas.map((area) => (
                <tr key={area.id} className="border-t border-slate-100">
                  <th scope="row" className="py-2.5 pr-4 text-left font-medium text-ink">
                    {area.label}
                  </th>
                  {roleOrder.map((role) => (
                    <td
                      key={role}
                      className={`px-3 py-2.5 ${canView(role, area.id) ? "font-medium text-brand" : "text-slate-500"}`}
                    >
                      {canView(role, area.id) ? "Yes" : "No"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Partners and developers see only the projects they are named on, without money.
        </p>
      </section>

      {draft ? (
        <Drawer
          title={open ? open.name : "Add person"}
          subtitle={open ? status(open).label : undefined}
          onClose={() => setDraft(null)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void save(false);
            }}
            className="flex flex-col gap-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input
                  required
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  className={`${ui.input} h-11`}
                />
              </Field>
              <Field label="Job title">
                <input
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  className={`${ui.input} h-11`}
                />
              </Field>
              <Field label="Login email">
                <input
                  type="email"
                  autoComplete="off"
                  value={draft.email}
                  onChange={(event) => setDraft({ ...draft, email: event.target.value })}
                  className={`${ui.input} h-11`}
                />
              </Field>
              <Field label="Role">
                <select
                  value={draft.role}
                  disabled={Boolean(open) && open?.id === ownId}
                  onChange={(event) => setDraft({ ...draft, role: event.target.value as TeamRole })}
                  className={`${ui.input} h-11`}
                >
                  {roleOrder.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <p className="rounded-2xl bg-slate-50 p-4 text-[0.95rem] text-slate-700">
              {roleAccess[draft.role]}
            </p>
            <Field label="What they work on">
              <textarea
                rows={3}
                value={draft.focus}
                onChange={(event) => setDraft({ ...draft, focus: event.target.value })}
                className={`${ui.input} py-2.5`}
              />
            </Field>
            {open && open.id !== ownId ? (
              <label className="flex items-center gap-3 text-[0.95rem] text-ink">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
                  className="h-5 w-5 accent-emerald-700"
                />
                Account is on
              </label>
            ) : null}
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className={ui.dark}>
                {busy ? "Saving…" : "Save"}
              </button>
              {draft.email.trim() && draft.active ? (
                <button
                  type="button"
                  disabled={busy || !draft.name.trim()}
                  onClick={() => void save(true)}
                  className={ui.light}
                >
                  {open?.hasLogin ? "Save and send password reset" : "Save and send invite"}
                </button>
              ) : null}
            </div>
          </form>
          {open && open.id !== ownId ? (
            <section className="mt-auto border-t border-slate-200 pt-5">
              <DeleteButton
                label="Delete person"
                question={`Delete ${open.name}? Their past payouts stay on the books.`}
                onDelete={async () => {
                  const result = await callApi(
                    `/api/cms/team?id=${encodeURIComponent(open.id)}`,
                    "DELETE",
                  );
                  if (result.error !== null) {
                    toast.fail(result.error);
                    return;
                  }
                  setDraft(null);
                  setTeam((current) => current.filter((member) => member.id !== open.id));
                  toast.ok(`${open.name} deleted.`);
                  router.refresh();
                }}
              />
            </section>
          ) : null}
        </Drawer>
      ) : null}

      {link ? (
        <Dialog
          title={link.emailed ? "Link sent" : "The email did not go out"}
          onClose={() => setLink(null)}
        >
          <p className="text-[0.95rem] text-slate-700">
            {link.emailed
              ? `${link.name} will get the link at ${link.email}. You can also pass it on yourself.`
              : `Send this link to ${link.name} yourself, for example on WhatsApp.`}{" "}
            It works once, so share it only with them.
          </p>
          <p className="break-all rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">{link.url}</p>
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() =>
                navigator.clipboard.writeText(link.url).then(
                  () => toast.ok("Link copied."),
                  () => toast.fail("Could not copy. Select the link and copy it by hand."),
                )
              }
              className={ui.light}
            >
              <Copy aria-hidden="true" className="h-4 w-4" />
              Copy link
            </button>
            <button type="button" onClick={() => setLink(null)} className={ui.dark}>
              Done
            </button>
          </div>
        </Dialog>
      ) : null}
      {toast.view}
    </div>
  );
}
