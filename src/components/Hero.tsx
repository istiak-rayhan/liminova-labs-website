import HeroArt from "@/components/HeroArt";
import { Chip, PillLink } from "@/components/ui";
import { getBookingHref, site } from "@/data/site";

const proof = [
  { value: "5", label: "platforms in production" },
  { value: "6", label: "industries shipped" },
  { value: "1 day", label: "typical first reply" },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="shell grid items-center gap-10 pb-14 pt-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-8 lg:pb-20 lg:pt-12">
        <div className="flex flex-col items-start gap-7 lg:gap-9">
          <Chip>Software studio · {site.location}</Chip>
          <h1 className="display-hero text-ink">
            We design, ship
            <br />
            and grow
            <br />
            <span className="text-grad">
              product
              <br />
              platforms.
            </span>
          </h1>
          <p className="body-lg max-w-[40rem] text-body">
            Web apps, Flutter clients, admin panels and LMS platforms for founders and agencies.
            Growth work starts only once the product can convert.
          </p>
          <div className="flex flex-wrap gap-3">
            <PillLink href={getBookingHref()} event="cta_book_hero">
              Book a consultation
            </PillLink>
            <PillLink href="/#contact" variant="secondary" event="cta_brief_hero">
              Send a brief
            </PillLink>
          </div>
          <dl className="flex flex-wrap gap-x-10 gap-y-3">
            {proof.map((item) => (
              <div key={item.label} className="flex items-baseline gap-2.5">
                <dt className="order-2 text-base text-muted">{item.label}</dt>
                <dd className="title-item order-1 text-ink">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <HeroArt />
      </div>
    </section>
  );
}
