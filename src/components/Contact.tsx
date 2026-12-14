"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Paperclip, X } from "lucide-react";
import { PillDot, pillClass } from "@/components/ui";
import { site } from "@/data/site";
import { track } from "@/lib/track";
import { ATTACHMENT_ACCEPT, ATTACHMENT_HINT, checkAttachment } from "@/lib/attachment";
import {
  budgetBands,
  projectTypes,
  timelines,
  type ContactPayload,
} from "@/lib/contact-schema";

const emptyForm: ContactPayload & { website: string } = {
  name: "",
  email: "",
  company: "",
  projectType: projectTypes[0],
  budget: budgetBands[0],
  timeline: timelines[3],
  message: "",
  consent: false,
  website: "",
};

const label = "text-[1.0625rem] font-medium text-ink";
const field =
  "w-full rounded-2xl border-[1.5px] border-line bg-white px-5 text-[1.0625rem] text-ink placeholder:text-muted outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-emerald-100";

export default function Contact() {
  const [formData, setFormData] = useState(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [attachmentLost, setAttachmentLost] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof typeof emptyForm>(key: K, value: (typeof emptyForm)[K]) =>
    setFormData((current) => ({ ...current, [key]: value }));

  const pickFile = (picked: File | null) => {
    setFileError("");
    if (!picked) {
      setFile(null);
      return;
    }
    const problem = checkAttachment(picked);
    if (problem) {
      setFile(null);
      setFileError(problem);
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setFile(picked);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("loading");
    setErrorMessage("");

    const body = new FormData();
    for (const [key, value] of Object.entries(formData)) body.append(key, String(value));
    if (file) body.append("attachment", file);

    try {
      const res = await fetch("/api/contact", { method: "POST", body });
      const payload = await res.json().catch(() => ({}));

      if (res.ok) {
        setStatus("success");
        setAttachmentLost(Boolean(payload.attachmentLost));
        track("contact_submit", {
          projectType: formData.projectType,
          budget: formData.budget,
          timeline: formData.timeline,
          attachment: Boolean(file),
        });
        setFormData(emptyForm);
        setFile(null);
        if (fileInput.current) fileInput.current.value = "";
      } else {
        setStatus("error");
        setErrorMessage(payload.error ?? "Failed to send. Try again.");
      }
    } catch {
      setStatus("error");
      setErrorMessage("Network error. Try again.");
    }
  };

  return (
    <section id="contact" className="section-pad border-t border-line bg-white">
      <div className="shell grid items-start gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-20">
        <div className="flex flex-col gap-8">
          <h2 className="display-section text-ink">
            Tell us what
            <br />
            <span className="text-grad">you are building.</span>
          </h2>
          <p className="body-lg max-w-[40rem] text-body">
            {site.responseSla} We talk the project through on a short call, then send a clear
            scope and quote. Prefer a calendar slot?{" "}
            <Link href="/book" className="font-medium text-brand underline underline-offset-4">
              Book a consultation
            </Link>
            .
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/08-contact.svg"
            alt=""
            loading="lazy"
            className="floaty hidden w-full max-w-[33rem] lg:block"
            style={{ "--float-speed": "8s" } as React.CSSProperties}
          />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 rounded-[2rem] border-[1.5px] border-line bg-page p-6 sm:p-8 lg:p-10"
        >
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={formData.website}
              onChange={(event) => set("website", event.target.value)}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <label htmlFor="name" className={label}>
                Hello, my name is
              </label>
              <input
                id="name"
                name="name"
                required
                autoComplete="name"
                placeholder="Full name"
                value={formData.name}
                onChange={(event) => set("name", event.target.value)}
                className={`${field} h-16`}
              />
            </div>
            <div className="flex flex-col gap-2.5">
              <label htmlFor="email" className={label}>
                Here is my email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="Work email"
                value={formData.email}
                onChange={(event) => set("email", event.target.value)}
                className={`${field} h-16`}
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <label htmlFor="company" className={label}>
                Company
              </label>
              <input
                id="company"
                name="company"
                required
                autoComplete="organization"
                placeholder="Company or project name"
                value={formData.company}
                onChange={(event) => set("company", event.target.value)}
                className={`${field} h-16`}
              />
            </div>
            <div className="flex flex-col gap-2.5">
              <label htmlFor="projectType" className={label}>
                What do you need?
              </label>
              <select
                id="projectType"
                name="projectType"
                value={formData.projectType}
                onChange={(event) =>
                  set("projectType", event.target.value as ContactPayload["projectType"])
                }
                className={`${field} h-16`}
              >
                {projectTypes.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <label htmlFor="budget" className={label}>
                Budget
              </label>
              <select
                id="budget"
                name="budget"
                value={formData.budget}
                onChange={(event) => set("budget", event.target.value as ContactPayload["budget"])}
                className={`${field} h-16`}
              >
                {budgetBands.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2.5">
              <label htmlFor="timeline" className={label}>
                Timeline
              </label>
              <select
                id="timeline"
                name="timeline"
                value={formData.timeline}
                onChange={(event) =>
                  set("timeline", event.target.value as ContactPayload["timeline"])
                }
                className={`${field} h-16`}
              >
                {timelines.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <label htmlFor="message" className={label}>
              About the project
            </label>
            <textarea
              id="message"
              name="message"
              required
              minLength={20}
              rows={5}
              placeholder="What are you building, and what should exist in 90 days?"
              value={formData.message}
              onChange={(event) => set("message", event.target.value)}
              className={`${field} resize-y py-4`}
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <input
                ref={fileInput}
                id="attachment"
                name="attachment"
                type="file"
                accept={ATTACHMENT_ACCEPT}
                className="sr-only"
                aria-describedby="attachment-hint"
                onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
              />
              <label
                htmlFor="attachment"
                className="inline-flex h-13 cursor-pointer items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-white px-5 py-3 text-[1.0625rem] font-medium text-ink hover:bg-mint has-[:focus-visible]:outline-2"
              >
                <Paperclip aria-hidden="true" className="h-5 w-5" />
                {file ? "Change file" : "Attach a file"}
              </label>
              {file ? (
                <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-mint py-1.5 pl-4 pr-1.5 text-[0.95rem] text-ink">
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => {
                      pickFile(null);
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </span>
              ) : null}
              <p id="attachment-hint" className="text-[0.95rem] text-muted">
                {ATTACHMENT_HINT} A Google Docs link in the message works too.
              </p>
            </div>
            {fileError ? (
              <p role="alert" className="flex items-center gap-2 text-[0.95rem] text-red-700">
                <AlertCircle aria-hidden="true" className="h-4 w-4" />
                {fileError}
              </p>
            ) : null}
          </div>

          <label className="flex items-start gap-3 text-[0.95rem] leading-6 text-body">
            <input
              type="checkbox"
              name="consent"
              required
              checked={formData.consent}
              onChange={(event) => set("consent", event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-emerald-700"
            />
            <span>
              I agree that {site.name} may use these details to reply to my inquiry, as described
              in the{" "}
              <Link href="/privacy" className="font-medium text-brand underline underline-offset-4">
                privacy policy
              </Link>
              .
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="submit"
              disabled={status === "loading"}
              className={`${pillClass("primary")} disabled:opacity-70`}
            >
              {status === "loading" ? "Sending…" : "Send brief"}
              <PillDot />
            </button>
            <div aria-live="polite" className="text-[0.95rem]">
              {status === "success" ? (
                <p className="flex items-center gap-2 font-medium text-brand">
                  <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
                  {attachmentLost
                    ? `Brief received, but your file did not come through. Please email it to ${site.email}.`
                    : "Brief sent. We will reply within one business day."}
                </p>
              ) : status === "error" ? (
                <p className="flex items-center gap-2 font-medium text-red-700">
                  <AlertCircle aria-hidden="true" className="h-5 w-5" />
                  {errorMessage}
                </p>
              ) : (
                <p className="text-muted">
                  Or write to{" "}
                  <a href={`mailto:${site.email}`} className="font-medium text-ink">
                    {site.email}
                  </a>
                </p>
              )}
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
