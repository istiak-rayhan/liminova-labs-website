"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

export type Shot = { src: string; alt: string };

/** Position of each floating screen on a 1680 x 860 stage: x, y, width, height, depth. */
const slots = [
  [40, 90, 380, 250, 26],
  [470, 30, 250, 170, 44],
  [90, 420, 280, 200, 36],
  [330, 640, 230, 160, 54],
  [1010, 60, 260, 180, 40],
  [1300, 150, 340, 230, 22],
  [1340, 470, 250, 300, 48],
  [700, 640, 330, 190, 30],
  [1140, 650, 200, 150, 60],
] as const;

function FloatingShot({
  shot,
  slot,
  index,
  mx,
  my,
  scroll,
}: {
  shot: Shot;
  slot: (typeof slots)[number];
  index: number;
  mx: MotionValue<number>;
  my: MotionValue<number>;
  scroll: MotionValue<number>;
}) {
  const [left, top, width, height, depth] = slot;
  const x = useTransform(mx, (value) => value * depth);
  const y = useTransform([my, scroll] as MotionValue<number>[], ([pointer, progress]: number[]) =>
    pointer * depth * 0.7 + (0.5 - progress) * depth * 3.2,
  );
  const rotate = useTransform(mx, (value) => value * (index % 2 ? 2.4 : -2.4));
  return (
    <motion.div
      className="absolute"
      style={{
        left: `${(left / 1680) * 100}%`,
        top: `${(top / 860) * 100}%`,
        width: `${(width / 1680) * 100}%`,
        aspectRatio: `${width} / ${height}`,
        x,
        y,
        rotate,
        translateZ: depth,
      }}
    >
      <div
        className="floaty relative h-full w-full overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-18px_rgba(5,59,46,0.35)]"
        style={
          {
            "--float-speed": `${6 + (index % 4)}s`,
            "--float-delay": `-${index * 0.9}s`,
          } as React.CSSProperties
        }
      >
        <Image
          src={shot.src}
          alt={shot.alt}
          fill
          draggable={false}
          className="object-cover object-top"
          sizes="(min-width: 1024px) 22vw, 60vw"
        />
      </div>
    </motion.div>
  );
}

function Copy({ centered = false }: { centered?: boolean }) {
  return (
    <div className={`flex flex-col gap-5 ${centered ? "items-center text-center" : ""}`}>
      <h2 className="display-section text-ink">
        Interfaces people
        <br />
        <span className="text-grad">enjoy using.</span>
      </h2>
      <p className="body-lg max-w-[38rem] text-body">
        Design is part of every build: clear flows, data-rich dashboards and mobile screens that
        feel native.
      </p>
    </div>
  );
}

function ShotRow({ shots, reverse = false }: { shots: Shot[]; reverse?: boolean }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0">
      {shots.map((shot) => (
        <li
          key={shot.src}
          className="relative mx-2 aspect-[4/3] w-56 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_36px_-18px_rgba(5,59,46,0.35)]"
        >
          <Image src={shot.src} alt={hidden ? "" : shot.alt} fill className="object-cover object-top" sizes="14rem" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee overflow-hidden py-3" style={{ "--marquee-speed": "38s" } as React.CSSProperties}>
      <div className={`marquee-track ${reverse ? "reverse" : ""}`}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

/**
 * Product screens floating around the headline. With a mouse they drift at
 * different depths toward the pointer and shift as the page scrolls; on small
 * screens they become two rows that scroll in opposite directions.
 */
export default function UiShowcase({ shots }: { shots: Shot[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [interactive, setInteractive] = useState(false);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const mx = useSpring(px, { stiffness: 60, damping: 16, mass: 0.7 });
  const my = useSpring(py, { stiffness: 60, damping: 16, mass: 0.7 });
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start end", "end start"] });
  const still = useMotionValue(0.5);
  const scroll = reduceMotion ? still : scrollYProgress;

  useEffect(() => {
    if (reduceMotion) return;
    const fine = window.matchMedia("(pointer: fine)");
    const update = () => setInteractive(fine.matches);
    update();
    fine.addEventListener("change", update);
    return () => fine.removeEventListener("change", update);
  }, [reduceMotion]);

  useEffect(() => {
    if (!interactive) return;
    const onMove = (event: PointerEvent) => {
      const node = stage.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      px.set(Math.max(-1, Math.min(1, (event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2))));
      py.set(Math.max(-1, Math.min(1, (event.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2))));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [interactive, px, py]);

  if (!shots.length) return null;
  const half = Math.ceil(shots.length / 2);

  return (
    <section id="interfaces" className="overflow-hidden bg-ice py-14 lg:py-10">
      {/* Small screens: copy with two moving rows of screens. */}
      <div className="flex flex-col gap-8 lg:hidden">
        <ShotRow shots={shots.slice(0, half)} />
        <div className="shell">
          <Copy />
        </div>
        <ShotRow shots={shots.slice(half)} reverse />
      </div>

      {/* Large screens: screens float around the headline. */}
      <div className="shell hidden lg:block">
        <div ref={stage} className="relative aspect-[1680/860]" style={{ perspective: "1600px" }}>
          {shots.slice(0, slots.length).map((shot, index) => (
            <FloatingShot
              key={shot.src}
              shot={shot}
              slot={slots[index]}
              index={index}
              mx={mx}
              my={my}
              scroll={scroll}
            />
          ))}
          <div className="absolute inset-0 flex items-center justify-center">
            <Copy centered />
          </div>
        </div>
      </div>
    </section>
  );
}
