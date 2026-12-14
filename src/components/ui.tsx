import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import TrackLink from "@/components/TrackLink";

type Variant = "primary" | "secondary" | "onDeep";

const variantClass: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-emerald-800",
  secondary: "bg-white text-ink border border-line hover:border-ink",
  onDeep: "bg-white text-ink hover:bg-mint",
};

const dotClass: Record<Variant, string> = {
  primary: "bg-white text-brand",
  secondary: "bg-ink text-white",
  onDeep: "bg-emerald-400 text-deep",
};

export function pillClass(variant: Variant = "primary", size: "sm" | "lg" = "lg") {
  const sizing =
    size === "lg" ? "h-14 pl-7 pr-2 gap-4 text-[1.0625rem]" : "h-12 pl-5 pr-1.5 gap-3 text-[0.95rem]";
  return `group/pill inline-flex shrink-0 items-center rounded-full font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${sizing} ${variantClass[variant]}`;
}

export function PillDot({
  variant = "primary",
  size = "lg",
}: {
  variant?: Variant;
  size?: "sm" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full transition-transform duration-300 group-hover/pill:rotate-45 ${size === "lg" ? "h-10 w-10" : "h-9 w-9"} ${dotClass[variant]}`}
    >
      <ArrowUpRight className="h-5 w-5" />
    </span>
  );
}

export function PillLink({
  href,
  children,
  variant = "primary",
  size = "lg",
  event,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  size?: "sm" | "lg";
  event?: string;
  className?: string;
}) {
  const cls = `${pillClass(variant, size)} ${className}`.trim();
  const inner = (
    <>
      {children}
      <PillDot variant={variant} size={size} />
    </>
  );
  return event ? (
    <TrackLink href={href} event={event} className={cls}>
      {inner}
    </TrackLink>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

export function ArrowBadge({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition-transform duration-300 group-hover:rotate-45 ${className}`.trim()}
    >
      <ArrowUpRight className="h-5 w-5" />
    </span>
  );
}

export function Chip({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.9375rem] font-medium text-body ${className}`.trim()}
    >
      {children}
    </span>
  );
}

/** Big two-tone section heading on the left, short paragraph on the right. */
export function SectionHead({
  first,
  second,
  children,
  onDeep = false,
}: {
  first: string;
  second: string;
  children?: React.ReactNode;
  onDeep?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-20">
      <h2 className={`display-section ${onDeep ? "text-white" : "text-ink"}`}>
        {first}
        <br />
        <span className={onDeep ? "text-grad-bright" : "text-grad"}>{second}</span>
      </h2>
      {children ? (
        <p
          className={`body-lg lg:max-w-[38rem] lg:pt-3 ${onDeep ? "text-emerald-100" : "text-body"}`}
        >
          {children}
        </p>
      ) : null}
    </div>
  );
}
