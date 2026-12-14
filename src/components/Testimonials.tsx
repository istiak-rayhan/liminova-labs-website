import { SectionHead } from "@/components/ui";
import { testimonials } from "@/data/testimonials";

function initials(role: string) {
  return role
    .split(/\s+/)
    .filter((word) => /^[A-Z]/.test(word))
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
}

export default function Testimonials() {
  return (
    <section id="reviews" className="section-pad">
      <div className="shell">
        <SectionHead first="What clients" second="say after launch.">
          Feedback from the teams who run the platforms we built.
        </SectionHead>
      </div>
      <ul className="bleed-x no-scrollbar mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 lg:mt-16 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible">
        {testimonials.map((item) => (
          <li
            key={item.role}
            className="flex min-h-[26rem] w-[min(84vw,30rem)] shrink-0 snap-start flex-col justify-between gap-10 rounded-[2rem] border border-line bg-white p-7 lg:min-h-[31rem] lg:w-auto lg:p-9"
          >
            <figure className="contents">
              <blockquote className="flex flex-col gap-5">
                <span className="text-[1.0625rem] font-medium text-muted">Client review</span>
                <p className="font-display text-[clamp(1.25rem,1.6vw,1.875rem)] font-medium leading-[1.32] tracking-[-0.01em] text-ink">
                  “{item.quote}”
                </p>
              </blockquote>
              <figcaption className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-mint text-base font-semibold text-brand"
                >
                  {initials(item.role)}
                </span>
                <span className="flex flex-col">
                  <span className="text-[1.0625rem] font-medium text-ink">{item.role}</span>
                  <span className="text-[0.95rem] text-muted">{item.context}</span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
