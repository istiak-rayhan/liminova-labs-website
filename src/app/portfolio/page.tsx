import type { Metadata } from "next";
import Link from "next/link";
import ProjectStage, { tintOf } from "@/components/ProjectStage";
import { ArrowBadge, Chip } from "@/components/ui";
import { getPublishedProjects } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata(
  "/portfolio",
  "Work",
  "Case studies from Liminova Labs: learning platforms, exam prep apps, inventory software, restaurant POS and online stores.",
);

export default async function PortfolioIndexPage() {
  const projects = await getPublishedProjects();

  return (
    <main className="shell pb-24 pt-16">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-20">
        <h1 className="display-section text-ink">
          Selected <span className="text-grad">work</span>
        </h1>
        <p className="body-lg text-body lg:max-w-[34rem]">
          Products we designed and built, shown through their real screens.
        </p>
      </div>

      <ul className="mt-12 flex flex-col gap-6 lg:mt-16 lg:gap-8">
        {projects.map((project, index) => (
          <li key={project.slug}>
            <Link
              href={`/portfolio/${project.slug}`}
              className={`group grid overflow-hidden rounded-[2rem] border border-line transition-colors hover:border-accent-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:grid-cols-[5fr_8fr] ${tintOf(project, index).soft}`}
            >
              <div className="flex flex-col gap-6 p-6 lg:p-10">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-display text-[clamp(2rem,3.6vw,4.25rem)] font-semibold leading-none tracking-[-0.025em] text-ink">
                    {project.title}
                  </h2>
                  <ArrowBadge />
                </div>
                <p className="body-lg line-clamp-4 text-body">
                  {project.proofLine || project.summary}
                </p>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Chip>{project.category}</Chip>
                  {project.year ? <Chip>{project.year}</Chip> : null}
                </div>
              </div>
              <ProjectStage
                project={project}
                index={index}
                eager={index === 0}
                className="aspect-[16/10.5] lg:aspect-[16/9.5]"
              />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
