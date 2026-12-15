import Image from "next/image";
import type { Project, ProjectFrame, ProjectTint } from "@/data/projects";

/** Soft page colour behind a project, and the stronger one behind its screens. */
export const tintClass: Record<ProjectTint, { soft: string; stage: string }> = {
  mint: { soft: "bg-mint", stage: "bg-linear-to-br from-[#c9efdc] to-[#8ed8b8]" },
  ice: { soft: "bg-ice", stage: "bg-linear-to-br from-[#c6eef4] to-[#8fd3e0]" },
  sand: { soft: "bg-sand", stage: "bg-linear-to-br from-[#f8e8bd] to-[#ecc987]" },
  lime: { soft: "bg-lime", stage: "bg-linear-to-br from-[#e0f2c0] to-[#b9da86]" },
  lilac: { soft: "bg-lilac", stage: "bg-linear-to-br from-[#ddcffa] to-[#ad93ea]" },
};

const order: ProjectTint[] = ["mint", "ice", "sand", "lime"];

export function tintOf(project: Project, index = 0) {
  return tintClass[project.tint ?? order[index % order.length]];
}

export function frameOf(project: Project, src: string): ProjectFrame {
  return project.imageInfo?.[src]?.frame ?? "browser";
}

export function altOf(project: Project, src: string) {
  return project.imageInfo?.[src]?.caption || `${project.title} screen`;
}

type ShotProps = { src: string; alt: string; sizes: string; eager?: boolean; className?: string };

export function BrowserShot({ src, alt, sizes, eager, className = "" }: ShotProps) {
  return (
    <div
      className={`overflow-hidden rounded-xl bg-[#15171f] shadow-[0_30px_60px_-24px_rgba(11,18,32,0.55)] ring-1 ring-black/10 lg:rounded-2xl ${className}`}
    >
      <div aria-hidden="true" className="flex h-6 items-center gap-1.5 px-3 lg:h-8 lg:px-4">
        <span className="h-2 w-2 rounded-full bg-white/30" />
        <span className="h-2 w-2 rounded-full bg-white/30" />
        <span className="h-2 w-2 rounded-full bg-white/30" />
      </div>
      {/* The frame takes the screen's own shape, so wide screens are not cut. */}
      <Image
        src={src}
        alt={alt}
        width={1600}
        height={1000}
        draggable={false}
        loading={eager ? "eager" : "lazy"}
        className="block h-auto w-full bg-white"
        sizes={sizes}
      />
    </div>
  );
}

export function PhoneShot({ src, alt, sizes, eager, className = "" }: ShotProps) {
  return (
    <div
      className={`flow-root rounded-[13%/6.1%] bg-[#0b0d13] shadow-[0_30px_60px_-20px_rgba(11,18,32,0.6)] ring-1 ring-white/20 ${className}`}
    >
      <div className="relative m-[3.2%] aspect-[390/844] overflow-hidden rounded-[11%/5.1%] bg-white">
        <Image
          src={src}
          alt={alt}
          fill
          draggable={false}
          loading={eager ? "eager" : "lazy"}
          className="object-cover object-top"
          sizes={sizes}
        />
      </div>
    </div>
  );
}

/**
 * The cover of a project: its first wide screen in a browser frame with the
 * first phone screen in front. "card" crops closer for small spaces.
 */
export default function ProjectStage({
  project,
  index = 0,
  layout = "wide",
  eager = false,
  className = "",
}: {
  project: Project;
  index?: number;
  layout?: "wide" | "card";
  eager?: boolean;
  className?: string;
}) {
  const wide = project.images.find((src) => frameOf(project, src) === "browser");
  const phones = project.images.filter((src) => frameOf(project, src) === "phone");
  const card = layout === "card";
  const tint = tintOf(project, index).stage;
  const base = `relative overflow-hidden ${tint} ${className}`;

  if (!wide) {
    return (
      <div className={`${base} flex items-start justify-center gap-[5%] px-[8%] pt-[7%]`}>
        {phones.slice(0, card ? 2 : 3).map((src, at) => (
          <PhoneShot
            key={src}
            src={src}
            alt={altOf(project, src)}
            eager={eager}
            sizes="(min-width: 1024px) 18rem, 40vw"
            className={`${card ? "w-[42%]" : "w-[24%]"} ${at % 2 ? "mt-[7%]" : ""}`}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={base}>
      <BrowserShot
        src={wide}
        alt={altOf(project, wide)}
        eager={eager}
        sizes={card ? "(min-width: 1024px) 36rem, 100vw" : "(min-width: 1024px) 60vw, 92vw"}
        className={`absolute transition-transform duration-700 group-hover:-translate-y-1.5 ${
          card
            ? "left-[7%] top-[9%] w-[112%]"
            : phones.length
              ? "left-[6%] top-[9%] w-[80%]"
              : "left-[8%] top-[9%] w-[84%]"
        }`}
      />
      {phones[0] ? (
        <PhoneShot
          src={phones[0]}
          alt={altOf(project, phones[0])}
          eager={eager}
          sizes={card ? "(min-width: 1024px) 11rem, 32vw" : "(min-width: 1024px) 16rem, 22vw"}
          className={`absolute transition-transform duration-700 group-hover:-translate-y-3 ${
            card ? "right-[6%] top-[34%] w-[33%]" : "right-[5%] top-[24%] w-[20%]"
          }`}
        />
      ) : null}
    </div>
  );
}
