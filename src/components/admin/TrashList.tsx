"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, ui, useToast } from "@/components/admin/kit";
import type { TrashEntry, TrashKind } from "@/lib/cms-types";

const kinds: Record<TrashKind, string> = {
  lead: "Lead",
  outreach: "Cold lead",
  project: "Project",
  member: "Person",
  payout: "Payout",
  receipt: "Receipt",
  overhead: "Cost",
  investment: "Investment",
};

type Row = Pick<TrashEntry, "id" | "kind" | "label" | "deletedAt" | "deletedBy">;

export default function TrashList({ entries }: { entries: Row[] }) {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState(entries);
  const [busy, setBusy] = useState("");

  async function restore(row: Row) {
    setBusy(row.id);
    const result = await callApi("/api/cms/trash", "POST", { id: row.id });
    setBusy("");
    if (result.error !== null) {
      toast.fail(result.error);
      return;
    }
    setRows((current) => current.filter((item) => item.id !== row.id));
    toast.ok(
      row.kind === "member"
        ? `${row.label} is back. Send a new invite so they can sign in.`
        : `${row.label} is back.`,
    );
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-2xl text-[0.95rem] text-slate-600">
        Deleted items stay here for 30 days, then they are gone for good.
      </p>
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className={ui.heading}>Nothing deleted in the last 30 days</p>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-3xl border border-slate-200 bg-white">
          <table className="w-full min-w-[40rem] text-[0.95rem]">
            <thead className="border-b border-slate-200 text-left text-sm text-slate-600">
              <tr>
                {["Item", "Type", "Deleted", "By"].map((heading) => (
                  <th key={heading} scope="col" className="px-5 py-3.5 font-medium">
                    {heading}
                  </th>
                ))}
                <th scope="col" className="px-5 py-3.5">
                  <span className="sr-only">Restore</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-100 first:border-t-0">
                  <th scope="row" className="px-5 py-3 text-left font-semibold text-ink">
                    {row.label}
                  </th>
                  <td className="px-5 py-3 text-slate-600">{kinds[row.kind]}</td>
                  <td className="px-5 py-3 text-slate-600">
                    {new Date(row.deletedAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    })}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{row.deletedBy}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      disabled={busy !== ""}
                      onClick={() => void restore(row)}
                      className={ui.light}
                    >
                      {busy === row.id ? "Restoring…" : "Restore"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toast.view}
    </div>
  );
}
