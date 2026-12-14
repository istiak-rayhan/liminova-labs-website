"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ArrowBadge, Chip, PillLink, SectionHead } from "@/components/ui";
import { track } from "@/lib/track";
import type { Project } from "@/data/projects";

const tints = ["bg-mint", "bg-ice", "bg-sand", "bg-lime"];

/**
 * Selected work as a full-width carousel: swipe on touch, drag with a mouse,
 * or use the arrow buttons. Scrolling is native, so keyboard and trackpads work.
 */
export default function Portfolio({ projects }: { projects: Project[] }) {
  const scroller = useRef<HTMLUListElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0 });
  const [progress, setProgress] = useState({ start: 0, size: 0.3 });
  const [dragging, setDragging] = useState(false);

  const measure = useCallback(() => {
    const node = scroller.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    const size = Math.min(1, node.clientWidth / node.scrollWidth);
    setProgress({ start: max > 0 ? (node.scrollLeft / max) * (1 - size) : 0, size });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  if (!projects.length) return null;

  const step = (direction: 1 | -1) => {
    const node = scroller.current;
    if (!node) return;
    const card = node.querySelector("li");
    const width = card ? card.getBoundingClientRect().width + 24 : node.clientWidth * 0.8;
    node.scrollBy({ left: direction * width, behavior: "smooth" });
  };

  return (
    <section id="portfolio" className="section-pad border-y border-line bg-white">
      <div className="shell">
        <SectionHead first="Platforms live" second="and in daily use.">
          Production platforms across LMS, inventory SaaS, civic prep, retail and restaurant
          operations. Case studies, not galleries.
        </SectionHead>
      </div>

      <ul
        ref={scroller}
        onScroll={measure}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || !scroller.current) return;
          drag.current = {
            active: true,
            moved: false,
            startX: event.clientX,
            startLeft: scroller.current.scrollLeft,
          };
        }}
        onPointerMove={(event) => {
          const state = drag.current;
          if (!state.active || !scroller.current) return;
          const delta = event.clientX - state.startX;
          if (Math.abs(delta) > 6 && !state.moved) {
            state.moved = true;
            setDragging(true);
          }
          if (state.moved) scroller.current.scrollLeft = state.startLeft - delta;
        }}
        onPointerUp={() => {
          drag.current.active = false;
          setDragging(false);
        }}
        onPointerLeave={() => {
          drag.current.active = false;
          setDragging(false);
        }}
        onClickCapture={(event) => {
          // A drag must not open the case study under the pointer.
          if (drag.current.moved) {
            event.preventDefault();
            event.stopPropagation();
            drag.current.moved = false;
          }
        }}
        className={`bleed-x no-scrollbar mt-12 flex gap-6 overflow-x-auto pb-2 lg:mt-16 ${dragging ? "cursor-grabbing select-none" : "cursor-grab snap-x snap-mandatory"}`}
      >
        {projects.map((project, index) => (
          <li key={project.slug} className="w-[min(84vw,32.5rem)] shrink-0 snap-start">
            <Link
              href={`/portfolio/${project.slug}`}
              draggable={false}
              onClick={() => track("portfolio_case_study", { slug: project.slug })}
              className={`group flex h-full flex-col gap-6 rounded-[2rem] border border-line p-6 transition-colors hover:border-accent-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:p-8 ${tints[index % tints.length]}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <h3 className="title-card text-ink">{project.title}</h3>
                  <p className="line-clamp-2 text-lg leading-7 text-body">{project.summary}</p>
                </div>
                <ArrowBadge />
              </div>
              <div className="relative aspect-[4/3.3] overflow-hidden rounded-[1.25rem] border border-line bg-white">
                {project.images[0] ? (
                  <Image
                    src={project.images[0]}
                    alt={`${project.title} screen`}
                    fill
                    draggable={false}
                    className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                    sizes="(min-width: 1024px) 30rem, 84vw"
                  />
                ) : null}
              </div>
              <div className="mt-auto">
                <Chip>{project.category}</Chip>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="shell mt-10 flex flex-wrap items-center justify-between gap-6">
        <div aria-hidden="true" className="relative h-1 w-full max-w-[38rem] flex-1 rounded-full bg-line">
          <span
            className="absolute inset-y-0 rounded-full bg-ink"
            style={{ left: `${progress.start * 100}%`, width: `${progress.size * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-3">
          <PillLink href="/portfolio" variant="secondary">
            View all projects
          </PillLink>
          <button
            type="button"
            aria-label="Previous project"
            onClick={() => step(-1)}
            className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-line bg-white text-ink hover:border-ink"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next project"
            onClick={() => step(1)}
            className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-line bg-white text-ink hover:border-ink"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
