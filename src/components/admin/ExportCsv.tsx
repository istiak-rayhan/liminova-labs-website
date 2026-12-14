"use client";

import { Download } from "lucide-react";
import { downloadCsv } from "@/components/admin/kit";

/** Saves the given rows as a spreadsheet file. */
export default function ExportCsv({
  name,
  rows,
  label = "Export CSV",
}: {
  name: string;
  rows: (string | number)[][];
  label?: string;
}) {
  return (
    <button
      type="button"
      disabled={rows.length < 2}
      onClick={() => downloadCsv(name, rows)}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 text-sm font-medium text-ink hover:bg-slate-50 disabled:opacity-50"
    >
      <Download aria-hidden="true" className="h-4 w-4" />
      {label}
    </button>
  );
}
