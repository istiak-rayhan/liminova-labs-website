"use client";

import Link from "next/link";
import ProjectStage, { tintOf } from "@/components/ProjectStage";
import { ArrowBadge, Chip } from "@/components/ui";
import { track } from "@/lib/track";
import type { Project } from "@/data/projects";

/** Big name, one proof line, staged screens. The whole card opens the case study. */
export default function ProjectCard({
  project,
  index,
  event = "portfolio_case_study",
}: {
  project: Project;
  index: number;
  event?: string;
}) {
  return (
    <Link
      href={`/portfolio/${project.slug}`}
      draggable={false}
      onClick={() => track(event, { slug: project.slug })}
      className={`group flex h-full flex-col overflow-hidden rounded-[2rem] border border-line transition-colors hover:border-accent-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${tintOf(project, index).soft}`}
    >
      <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8">
        <div className="flex items-start justify-between gap-4">
          <h3 className="title-card text-ink">{project.title}</h3>
          <ArrowBadge />
        </div>
        <p className="line-clamp-3 text-lg leading-7 text-body">
          {project.proofLine || project.summary}
        </p>
        <div className="mt-auto">
          <Chip>{project.category}</Chip>
        </div>
      </div>
      <ProjectStage project={project} index={index} layout="card" className="aspect-[4/3.3]" />
    </Link>
  );
}
