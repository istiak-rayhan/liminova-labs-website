import Link from "next/link";
import { ArrowBadge, Chip, PillLink, SectionHead } from "@/components/ui";
import { services } from "@/data/services";

const look: Record<string, { art: string; tint: string; fact: string }> = {
  "platform-engineering": {
    art: "/art/02-platform-engineering.svg",
    tint: "hover:bg-mint focus-visible:bg-mint",
    fact: "Focused build: 6–16 weeks",
  },
  "brand-growth": {
    art: "/art/03-brand-growth-marketing.svg",
    tint: "hover:bg-lime focus-visible:bg-lime",
    fact: "Runs in 30-day cycles",
  },
  "advanced-tech-ai": {
    art: "/art/04-advanced-tech-ai.svg",
    tint: "hover:bg-ice focus-visible:bg-ice",
    fact: "Added to a live product",
  },
  "technical-experts": {
    art: "/art/05-technical-experts.svg",
    tint: "hover:bg-sand focus-visible:bg-sand",
    fact: "Embedded for 4–12 weeks",
  },
};

/** `bare` leaves out the section heading and the "all services" button. */
export default function Services({ bare = false }: { bare?: boolean }) {
  return (
    <section id="services" className={bare ? "pb-16" : "section-pad"}>
      <div className="shell flex flex-col gap-12 lg:gap-16">
        {bare ? null : (
          <SectionHead first="From evaluation" second="to profit.">
            We evaluate the brand, engineer the platform, then grow demand against something that
            can convert. Agencies can also hire a named technical expert into their own squad.
          </SectionHead>
        )}

        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
          {services.map((service, index) => {
            const style = look[service.slug];
            return (
              <li key={service.slug}>
                <Link
                  href={`/services/${service.slug}`}
                  className={`group relative flex min-h-[27rem] flex-col justify-between overflow-hidden rounded-[2rem] border border-line bg-white p-7 transition-colors duration-300 hover:border-accent-deep focus-visible:border-accent-deep focus-visible:outline-none lg:min-h-[36rem] lg:p-8 ${style?.tint ?? ""}`}
                >
                  {style ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={style.art}
                      alt=""
                      loading="lazy"
                      className="card-art pointer-events-none absolute -right-[6%] top-[22%] w-[86%] opacity-30 transition-all duration-500 ease-out group-hover:-translate-y-3 group-hover:scale-[1.06] group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                  ) : null}
                  <div className="relative flex flex-col gap-6">
                    <div className="flex items-center justify-between">
                      <span className="text-[1.0625rem] font-medium text-muted">
                        {String(index + 1).padStart(2, "0")} · {service.eyebrow}
                      </span>
                      <ArrowBadge />
                    </div>
                    <h3 className="title-card text-ink">{service.title}</h3>
                  </div>
                  <div className="relative flex flex-col items-start gap-3.5">
                    {style ? <Chip>{style.fact}</Chip> : null}
                    <p className="text-lg leading-7 text-body">{service.summary}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        {bare ? null : (
          <div>
            <PillLink href="/services" variant="secondary">
              See all services
            </PillLink>
          </div>
        )}
      </div>
    </section>
  );
}
