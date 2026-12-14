"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

type Layer = {
  name: string;
  /** How far the layer drifts with the pointer, in px at full deflection. */
  depth: number;
  /** How far the layer lifts apart when the pointer is over the art, in px. */
  lift: number;
  float?: { speed: string; delay: string };
};

const layers: Layer[] = [
  { name: "ground", depth: -10, lift: 34 },
  { name: "layer1", depth: 8, lift: 18 },
  { name: "layer2", depth: 18, lift: 0 },
  { name: "layer3", depth: 30, lift: -22 },
  { name: "tiles", depth: 44, lift: -8, float: { speed: "7s", delay: "-2s" } },
  { name: "phone", depth: 38, lift: 4, float: { speed: "8s", delay: "-4s" } },
  { name: "star", depth: 54, lift: -40, float: { speed: "6s", delay: "0s" } },
];

function ArtLayer({
  layer,
  mx,
  my,
  spread,
}: {
  layer: Layer;
  mx: MotionValue<number>;
  my: MotionValue<number>;
  spread: MotionValue<number>;
}) {
  const x = useTransform(mx, (value) => value * layer.depth);
  const y = useTransform([my, spread] as MotionValue<number>[], ([pointer, open]: number[]) =>
    pointer * layer.depth * 0.6 + open * layer.lift,
  );
  return (
    <motion.div className="absolute inset-0" style={{ x, y, translateZ: layer.depth * 2 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/art/hero/${layer.name}.svg`}
        alt=""
        draggable={false}
        className={`h-full w-full select-none ${layer.float ? "floaty" : ""}`}
        style={
          layer.float
            ? ({ "--float-speed": layer.float.speed, "--float-delay": layer.float.delay } as React.CSSProperties)
            : undefined
        }
      />
    </motion.div>
  );
}

/**
 * Hero illustration drawn as seven stacked layers. On devices with a mouse the
 * whole scene tilts toward the pointer and the layers drift at different
 * speeds; hovering the art lifts the layers apart. Touch devices and
 * reduced-motion users get the gentle float only.
 */
export default function HeroArt() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [interactive, setInteractive] = useState(false);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const open = useMotionValue(0);
  const mx = useSpring(px, { stiffness: 70, damping: 16, mass: 0.6 });
  const my = useSpring(py, { stiffness: 70, damping: 16, mass: 0.6 });
  const spread = useSpring(open, { stiffness: 90, damping: 14 });
  const rotateY = useTransform(mx, (value) => value * 9);
  const rotateX = useTransform(my, (value) => value * -7);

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
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      px.set(Math.max(-1, Math.min(1, (event.clientX - cx) / (window.innerWidth / 2))));
      py.set(Math.max(-1, Math.min(1, (event.clientY - cy) / (window.innerHeight / 2))));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [interactive, px, py]);

  return (
    <div
      ref={ref}
      role="img"
      aria-label="A product built in three layers, from wireframe to finished interface to live product, with a mobile app beside it"
      className="relative mx-auto aspect-[1400/1240] w-full max-w-[52rem]"
      style={{ perspective: "1400px" }}
      onPointerEnter={() => interactive && open.set(1)}
      onPointerLeave={() => open.set(0)}
    >
      <div
        aria-hidden="true"
        className="absolute left-[14%] top-[12%] h-[76%] w-[76%] rounded-full bg-gradient-to-r from-emerald-200 to-cyan-200 opacity-60 blur-[90px]"
      />
      <motion.div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
      >
        {layers.map((layer) => (
          <ArtLayer key={layer.name} layer={layer} mx={mx} my={my} spread={spread} />
        ))}
      </motion.div>
    </div>
  );
}
