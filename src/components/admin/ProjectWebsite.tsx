"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Plus, Star, Upload, X } from "lucide-react";
import { SaveBar, useDraft, type SaveSection } from "@/components/admin/ProjectDraft";
import { Field, ui } from "@/components/admin/kit";
import { projectTints, type ProjectFrame, type ProjectImageInfo } from "@/data/projects";
import type { CmsProject } from "@/lib/cms-types";

// The hosting platform refuses uploads above 4.5 MB before our code sees them.
const MAX_UPLOAD = 4 * 1024 * 1024;

const websiteOf = (project: CmsProject) => ({
  published: project.published,
  featured: project.featured,
  slug: project.slug,
  clientLine: project.clientLine,
  category: project.category,
  industry: project.industry,
  year: project.year,
  role: project.role,
  liveUrl: project.liveUrl ?? "",
  summary: project.summary,
  challenge: project.challenge,
  approach: project.approach,
  outcome: project.outcome,
  before: project.before ?? "",
  after: project.after ?? "",
  tech: project.tech.join(", "),
  metrics: project.metrics.map(({ label, value }) => ({ label, value })),
  images: project.images,
  imageInfo: project.imageInfo ?? {},
  proofLine: project.proofLine ?? "",
  tint: project.tint ?? ("" as const),
});

type Draft = ReturnType<typeof websiteOf>;
type TextKey = {
  [K in keyof Draft]: Draft[K] extends string ? K : never;
}[keyof Draft];

export default function ProjectWebsite({
  project,
  save,
  onDirty,
  onError,
}: {
  project: CmsProject;
  save: SaveSection;
  onDirty: (dirty: boolean) => void;
  onError: (text: string) => void;
}) {
  const saved = websiteOf(project);
  const { draft, setDraft, set, dirty } = useDraft(saved, onDirty);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function upload(files: File[]) {
    setUploading(true);
    for (const file of files) {
      if (file.size > MAX_UPLOAD) {
        onError(`${file.name} is over 4 MB. Make it smaller and try again.`);
        continue;
      }
      const body = new FormData();
      body.append("file", file);
      try {
        const response = await fetch("/api/cms/upload", { method: "POST", body });
        const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!response.ok || !data.url) throw new Error(data.error);
        const url = data.url;
        setDraft((current) => ({ ...current, images: [...current.images, url] }));
      } catch (error) {
        onError((error instanceof Error && error.message) || `${file.name} could not be uploaded.`);
      }
    }
    setUploading(false);
  }

  const moveImage = (from: number, to: number) => {
    const images = [...draft.images];
    const [item] = images.splice(from, 1);
    images.splice(to, 0, item);
    set("images", images);
  };

  const describe = (src: string, patch: ProjectImageInfo) =>
    set("imageInfo", { ...draft.imageInfo, [src]: { ...draft.imageInfo[src], ...patch } });

  const line = (key: TextKey, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input
        value={draft[key]}
        onChange={(event) => set(key, event.target.value)}
        className={`${ui.input} h-11`}
      />
    </Field>
  );
  const area = (key: TextKey, label: string, rows = 4) => (
    <Field label={label}>
      <textarea
        rows={rows}
        value={draft[key]}
        onChange={(event) => set(key, event.target.value)}
        className={`${ui.input} py-2.5 leading-6`}
      />
    </Field>
  );
  const iconButton =
    "inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink hover:bg-slate-200 disabled:opacity-40";

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const result = await save("website", { ...draft, tech: draft.tech.split(",") });
        if (result) setDraft(websiteOf(result));
        setBusy(false);
      }}
      className="flex flex-col gap-5"
    >
      <section className={`${ui.card} flex flex-col gap-3 sm:flex-row sm:gap-10`}>
        {(
          [
            ["published", "Show on the website", "Needs a summary and at least one image."],
            ["featured", "Feature it", "Featured projects come first."],
          ] as const
        ).map(([key, label, hint]) => (
          <label key={key} className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={draft[key]}
              onChange={(event) => set(key, event.target.checked)}
              className="mt-0.5 h-5 w-5 accent-emerald-700"
            />
            <span>
              <span className="block text-[0.95rem] font-medium text-ink">{label}</span>
              <span className="block text-sm text-slate-600">{hint}</span>
            </span>
          </label>
        ))}
      </section>

      <section className={`${ui.card} flex flex-col gap-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={ui.heading}>Images</h2>
            <p className="mt-1 text-[0.95rem] text-slate-600">
              The first browser image and the first phone image make the cover. JPG, PNG or WebP, up
              to 4 MB each.
            </p>
          </div>
          <label className={`${ui.light} cursor-pointer focus-within:ring-4 focus-within:ring-emerald-100`}>
            <Upload aria-hidden="true" className="h-4 w-4" />
            {uploading ? "Uploading…" : "Add images"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              disabled={uploading}
              onChange={(event) => {
                void upload([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
              className="sr-only"
            />
          </label>
        </div>
        {draft.images.length ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {draft.images.map((image, index) => (
              <li
                key={`${image}-${index}`}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
              >
                <div className="relative aspect-video">
                  <Image
                    src={image}
                    alt={`Image ${index + 1}`}
                    fill
                    unoptimized
                    className="object-cover object-top"
                  />
                  {index === 0 ? (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-ink px-2.5 py-0.5 text-[0.8125rem] font-medium text-white">
                      Cover
                    </span>
                  ) : null}
                </div>
                <div className="grid grid-cols-[1fr_7.5rem] gap-2 p-2.5 pb-1">
                  <input
                    aria-label={`Caption for image ${index + 1}`}
                    placeholder="What this screen shows"
                    maxLength={160}
                    value={draft.imageInfo[image]?.caption ?? ""}
                    onChange={(event) => describe(image, { caption: event.target.value })}
                    className={`${ui.input} h-11`}
                  />
                  <select
                    aria-label={`Frame for image ${index + 1}`}
                    value={draft.imageInfo[image]?.frame ?? "browser"}
                    onChange={(event) =>
                      describe(image, { frame: event.target.value as ProjectFrame })
                    }
                    className={`${ui.input} h-11`}
                  >
                    <option value="browser">Browser</option>
                    <option value="phone">Phone</option>
                  </select>
                </div>
                <div className="flex items-center gap-1 p-1.5">
                  <button
                    type="button"
                    aria-label={`Move image ${index + 1} earlier`}
                    disabled={index === 0}
                    onClick={() => moveImage(index, index - 1)}
                    className={iconButton}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move image ${index + 1} later`}
                    disabled={index === draft.images.length - 1}
                    onClick={() => moveImage(index, index + 1)}
                    className={iconButton}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Use image ${index + 1} as the cover`}
                    title="Use as cover"
                    disabled={index === 0}
                    onClick={() => moveImage(index, 0)}
                    className={iconButton}
                  >
                    <Star className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove image ${index + 1}`}
                    onClick={() =>
                      set("images", draft.images.filter((_, position) => position !== index))
                    }
                    className={`${iconButton} ml-auto hover:text-red-700`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[0.95rem] text-slate-600">No images yet.</p>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section className={`${ui.card} flex flex-col gap-4`}>
          <h2 className={ui.heading}>Story</h2>
          {line("proofLine", "Proof line", "One short result for the project card, such as a real number. Up to 120 characters.")}
          {area("summary", "Summary", 3)}
          {area("challenge", "Challenge")}
          {area("approach", "Approach")}
          {area("outcome", "Outcome")}
          {area("before", "Before", 2)}
          {area("after", "After", 2)}
        </section>
        <section className={`${ui.card} flex flex-col gap-4`}>
          <h2 className={ui.heading}>Facts</h2>
          {line("clientLine", "Client line", "One line under the title, such as who the client is.")}
          <div className="grid gap-4 sm:grid-cols-2">
            {line("category", "Category")}
            {line("industry", "Industry")}
            {line("year", "Year")}
            {line("role", "Our role")}
          </div>
          <Field label="Background colour" hint="Shown behind the screens.">
            <select
              value={draft.tint}
              onChange={(event) => set("tint", event.target.value as Draft["tint"])}
              className={`${ui.input} h-11`}
            >
              {draft.tint ? null : <option value="">Automatic</option>}
              {projectTints.map((tint) => (
                <option key={tint} value={tint}>
                  {tint[0].toUpperCase() + tint.slice(1)}
                </option>
              ))}
            </select>
          </Field>
          {line("liveUrl", "Live address", "Starts with https://")}
          {line("tech", "Tech", "Separate with commas.")}
          {line("slug", "Web address", `liminovalabs.io/portfolio/${draft.slug}. Changing it breaks old links.`)}
          <div className="flex flex-col gap-2">
            <p className={ui.label}>Key numbers</p>
            {draft.metrics.map((metric, index) => {
              const change = (patch: Partial<typeof metric>) =>
                set(
                  "metrics",
                  draft.metrics.map((item, at) => (at === index ? { ...item, ...patch } : item)),
                );
              return (
                <div key={index} className="flex gap-2">
                  <input
                    aria-label={`Number ${index + 1}`}
                    placeholder="40%"
                    value={metric.value}
                    onChange={(event) => change({ value: event.target.value })}
                    className={`${ui.input} h-11 max-w-32`}
                  />
                  <input
                    aria-label={`What number ${index + 1} means`}
                    placeholder="Faster checkout"
                    value={metric.label}
                    onChange={(event) => change({ label: event.target.value })}
                    className={`${ui.input} h-11`}
                  />
                  <button
                    type="button"
                    aria-label={`Remove number ${index + 1}`}
                    onClick={() =>
                      set("metrics", draft.metrics.filter((_, position) => position !== index))
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-red-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
            {draft.metrics.length < 6 ? (
              <button
                type="button"
                onClick={() => set("metrics", [...draft.metrics, { label: "", value: "" }])}
                className={`${ui.light} self-start`}
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                Add number
              </button>
            ) : null}
          </div>
        </section>
      </div>
      <SaveBar dirty={dirty} busy={busy || uploading} onReset={() => setDraft(saved)} />
    </form>
  );
}
