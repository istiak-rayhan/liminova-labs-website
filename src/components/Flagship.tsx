import { ArrowRight } from "lucide-react";
import Image from "next/image";
import TrackLink from "@/components/TrackLink";
import type { Project } from "@/data/projects";

const proofLines: Record<string, string> = {
  bfrench: "One platform for classes, payments, exams, and administration.",
  primexn: "One workspace for stock, documents, and warehouse movements.",
  prepcivic: "Practice themes, timed mocks, and progress in one exam app.",
  urbanride: "Booking, live maps, and trips in one Flutter client.",
  "livira-fashion": "A catalog and bag built to convert, before the ads.",
};

export default function Flagship({ project }: { project: Project }) {
  const line = proofLines[project.slug] ?? project.after ?? project.outcome;

  return (
    <section id="work" className="scroll-mt-24 pb-6">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.15fr)] lg:grid-cols-2 gap-4 sm:gap-10 items-center rounded-[1.75rem] border border-slate-200/80 bg-white p-3 sm:p-8 shadow-[0_22px_50px_-32px_rgba(15,23,42,0.45)]">
          <div className="relative aspect-[4/5] sm:aspect-[16/10] overflow-hidden rounded-xl bg-slate-950">
            <Image
              src={project.images[0]}
              alt={`${project.title} product interface`}
              fill
              className="object-cover object-top"
              sizes="(min-width: 1024px) 560px, 46vw"
            />
          </div>
          <div className="min-w-0 pr-1">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 mb-2">
              {project.title}
            </p>
            <p className="font-display text-[1.05rem] sm:text-3xl lg:text-[2.4rem] font-semibold text-slate-900 leading-snug">
              {line}
            </p>
            <TrackLink
              href={`/portfolio/${project.slug}`}
              event="case_study_open"
              eventData={{ project: project.slug, placement: "flagship" }}
              className="inline-flex items-center gap-1.5 mt-4 sm:mt-6 text-sm font-semibold text-slate-900 hover:text-emerald-700"
            >
              Read the case study
              <ArrowRight className="w-4 h-4" />
            </TrackLink>
          </div>
        </div>
      </div>
    </section>
  );
}
