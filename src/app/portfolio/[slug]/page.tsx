import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import ProjectCard from "@/components/ProjectCard";
import ProjectStage, {
  altOf,
  BrowserShot,
  frameOf,
  PhoneShot,
  tintOf,
} from "@/components/ProjectStage";
import TrackLink from "@/components/TrackLink";
import { Chip, pillClass, PillDot } from "@/components/ui";
import { projects } from "@/data/projects";
import { getPublishedProject, getPublishedProjects } from "@/lib/cms";
import { site } from "@/data/site";

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (!project) return { title: "Project" };

  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/portfolio/${project.slug}` },
    openGraph: {
      title: `${project.title} | ${site.name}`,
      description: project.summary,
      url: `/portfolio/${project.slug}`,
    },
  };
}

export default async function ProjectDetails({ params }: Props) {
  const { slug } = await params;
  const all = await getPublishedProjects();
  const position = all.findIndex((item) => item.slug === slug);
  const project = all[position];

  if (!project) notFound();

  const related = all.filter((item) => item.slug !== project.slug).slice(0, 2);
  const tint = tintOf(project, position);
  const wide = project.images.filter((src) => frameOf(project, src) === "browser");
  const phones = project.images.filter((src) => frameOf(project, src) === "phone");
  const screens = wide.slice(1);

  const facts = [
    ["Client", project.clientLine],
    ["Industry", project.industry],
    ["Year", project.year],
    ["Our role", project.role],
  ].filter(([, value]) => value?.trim());

  const story = [
    ["The problem", project.challenge],
    ["What we built", project.approach],
    ["The result", project.outcome],
  ].filter(([, value]) => value.trim());

  return (
    <main className="pb-24">
      <div className="shell pt-12 lg:pt-16">
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-2 font-medium text-brand hover:text-emerald-900"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All work
        </Link>
        <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:items-end lg:gap-20">
          <h1 className="display-section text-ink">{project.title}</h1>
          <div className="flex flex-col items-start gap-6">
            <p className="body-lg text-pretty text-body">{project.summary}</p>
            {project.liveUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center gap-2.5 rounded-full border border-line bg-white px-6 font-medium text-ink hover:border-ink"
              >
                Open live project <ExternalLink aria-hidden="true" className="h-4 w-4" />
              </a>
            ) : null}
          </div>
        </div>

        {project.images.length ? (
          <ProjectStage
            project={project}
            index={position}
            eager
            className="mt-12 aspect-[4/3] rounded-[2rem] lg:mt-16 lg:aspect-[16/8]"
          />
        ) : null}

        {facts.length ? (
          <dl className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xl text-muted">{label}</dt>
                <dd className="mt-1.5 text-[1.375rem] font-medium leading-8 text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      {project.metrics.length ? (
        <div className="shell mt-16 lg:mt-24">
          <dl className={`grid gap-x-10 gap-y-10 rounded-[2rem] p-8 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none lg:p-12 ${tint.soft}`}>
            {project.metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col-reverse justify-end gap-2">
                <dt className="text-lg leading-7 text-body">{metric.label}</dt>
                <dd className="font-display text-[clamp(2rem,3.4vw,4rem)] font-semibold leading-none tracking-[-0.025em] text-ink">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      <div className="shell mt-16 lg:mt-24">
        {story.map(([title, text]) => (
          <section
            key={title}
            className="grid gap-4 border-t border-line py-10 lg:grid-cols-[1fr_2fr] lg:gap-20 lg:py-14"
          >
            <h2 className="title-card text-ink">{title}</h2>
            <p className="body-lg max-w-[52rem] text-body">{text}</p>
          </section>
        ))}
      </div>

      {project.before && project.after ? (
        <dl className="shell grid gap-6 md:grid-cols-2">
          {[
            ["Before", project.before],
            ["After", project.after],
          ].map(([label, text]) => (
            <div key={label} className="rounded-[2rem] border border-line bg-white p-8">
              <dt className="title-item text-ink">{label}</dt>
              <dd className="mt-3 text-lg leading-7 text-body">{text}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {screens.length ? (
        <section className="shell mt-16 lg:mt-24">
          <h2 className="display-section text-ink">Inside the product</h2>
          <ul className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:mt-14">
            {screens.map((src, index) => {
              // An odd number of screens opens with one full-width screen.
              const full = index === 0 && screens.length % 2 === 1;
              const caption = project.imageInfo?.[src]?.caption;
              return (
                <li key={src} className={full ? "md:col-span-2" : ""}>
                  <figure>
                    <div className={`rounded-[2rem] p-[5%] ${tint.stage}`}>
                      <BrowserShot
                        src={src}
                        alt={altOf(project, src)}
                        sizes={full ? "(min-width: 1024px) 80vw, 90vw" : "(min-width: 768px) 42vw, 90vw"}
                      />
                    </div>
                    {caption ? (
                      <figcaption className="title-item mt-5 max-w-[34rem] text-ink">
                        {caption}
                      </figcaption>
                    ) : null}
                  </figure>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {phones.length > 1 ? (
        <section className="shell mt-16 lg:mt-24">
          <div className={`overflow-hidden rounded-[2rem] px-6 pt-10 lg:px-16 lg:pt-16 ${tint.soft}`}>
            <h2 className="title-card text-center text-ink">
              {wide.length ? "The same product on a phone" : "Inside the app"}
            </h2>
            <ul className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-10 sm:justify-center lg:gap-14 lg:pb-16">
              {phones.map((src) => {
                const caption = project.imageInfo?.[src]?.caption;
                return (
                  <li key={src} className="w-52 shrink-0 snap-center lg:w-72">
                    <figure>
                      <PhoneShot src={src} alt={altOf(project, src)} sizes="18rem" />
                      {caption ? (
                        <figcaption className="mt-5 text-center text-lg font-medium leading-6 text-ink">
                          {caption}
                        </figcaption>
                      ) : null}
                    </figure>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {project.tech.length ? (
        <div className="shell mt-16 flex flex-wrap items-center gap-2.5">
          <h2 className="mr-3 text-lg font-medium text-ink">Built with</h2>
          {project.tech.map((tech) => (
            <Chip key={tech}>{tech}</Chip>
          ))}
        </div>
      ) : null}

      <div className="shell mt-16 lg:mt-24">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[2rem] bg-deep p-8 lg:flex-row lg:items-center lg:p-14">
          <div>
            <h2 className="title-card text-white">Planning something similar?</h2>
            <p className="body-lg mt-3 text-emerald-100">{site.responseSla}</p>
          </div>
          <TrackLink
            href="/book"
            event="cta_book_case_study"
            eventData={{ project: project.slug }}
            className={pillClass("onDeep")}
          >
            Book a consultation
            <PillDot variant="onDeep" />
          </TrackLink>
        </div>
      </div>

      {related.length ? (
        <section className="shell mt-16 lg:mt-24">
          <h2 className="title-card text-ink">More work</h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {related.map((item) => (
              <li key={item.slug}>
                <ProjectCard
                  project={item}
                  index={all.indexOf(item)}
                  event="case_study_related"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: project.title,
            description: project.summary,
            creator: { "@type": "Organization", name: site.name },
          }),
        }}
      />
    </main>
  );
}
