"use client";

import { useEffect, useRef, useState } from "react";
import { ui } from "@/components/admin/kit";
import type { CmsProject } from "@/lib/cms-types";

export type Section = "overview" | "money" | "website";
export type SaveSection = (section: Section, fields: object) => Promise<CmsProject | null>;

/** Draft of one tab's fields. Falls back in step with the saved project after a save. */
export function useDraft<T extends object>(saved: T, report: (dirty: boolean) => void) {
  const [draft, setDraft] = useState(saved);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const notify = useRef(report);
  useEffect(() => {
    notify.current = report;
  });
  useEffect(() => notify.current(dirty), [dirty]);
  const set = <K extends keyof T>(key: K, value: T[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  return { draft, setDraft, set, dirty };
}

export function SaveBar({
  dirty,
  busy,
  onReset,
}: {
  dirty: boolean;
  busy: boolean;
  onReset: () => void;
}) {
  if (!dirty) return null;
  return (
    <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-white p-3 pl-5 shadow-[0_18px_40px_-14px_rgba(11,18,32,0.35)]">
      <p className="mr-auto text-[0.95rem] font-medium text-ink">Changes not saved yet</p>
      <button type="button" disabled={busy} onClick={onReset} className={ui.light}>
        Discard
      </button>
      <button type="submit" disabled={busy} className={ui.dark}>
        {busy ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}
