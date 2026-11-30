"use client";

import { useState } from "react";
import { cleanCompany } from "@/lib/finance";

export default function CompanyPicker({
  name = "company",
  value,
  companies,
  onChange,
  onAdd,
}: {
  name?: string;
  value: string;
  companies: string[];
  onChange: (value: string) => void;
  onAdd: (name: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const current = cleanCompany(value);
  const options = companies.some((item) => item.toLowerCase() === current.toLowerCase()) || !current
    ? companies
    : [...companies, current].sort((a, b) => a.localeCompare(b));

  function addCompany() {
    const next = cleanCompany(draft);
    if (!next) return;
    const existing = options.find((item) => item.toLowerCase() === next.toLowerCase());
    const chosen = existing ?? next;
    if (!existing) onAdd(chosen);
    onChange(chosen);
    setDraft("");
  }

  return (
    <div className="text-sm text-slate-600">
      <span className="font-medium text-slate-700">Company</span>
      <select
        name={name}
        value={current}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900"
      >
        <option value="">Select a company</option>
        {options.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <div className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="New company"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900"
        />
        <button type="button" onClick={addCompany} className="shrink-0 font-semibold text-emerald-700">
          Add
        </button>
      </div>
    </div>
  );
}
