import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import { getSocialLinks, site } from "@/data/site";
import { services } from "@/data/services";
import { industries } from "@/data/proof";

const company = [
  { href: "/portfolio", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/#process", label: "How we work" },
  { href: "/faq", label: "FAQ" },
  { href: "/book", label: "Book a consultation" },
  { href: "/login", label: "Log in" },
];

function Column({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={title} className="flex flex-col gap-4">
      <p className="text-[1.0625rem] font-medium text-white">{title}</p>
      <ul className="flex flex-col gap-3">
        {links.map((link) => (
          <li key={link.label}>
            <Link href={link.href} className="text-lg text-emerald-100 hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  const social = getSocialLinks();

  return (
    <footer className="overflow-hidden bg-deep text-emerald-100">
      <div className="shell flex flex-col gap-12 pb-10 pt-16 lg:gap-14 lg:pt-24">
        <Link href="/#contact" aria-label="Start a project: send a brief" className="block">
          <span aria-hidden="true" className="display-giant block">
            <span className="text-grad-bright">Let&rsquo;s build.</span>
          </span>
        </Link>

        <div className="flex flex-col gap-14 lg:flex-row lg:justify-between lg:gap-20">
          <div className="flex flex-col items-start gap-5">
            <div className="flex items-center gap-3">
              <BrandLogo size={40} />
              <span className="font-display text-2xl font-semibold tracking-tight text-white">
                {site.name}
              </span>
            </div>
            <p className="text-lg">Digital transformation partner in Dhaka</p>
            <a href={`mailto:${site.email}`} className="title-card text-white hover:text-emerald-200">
              {site.email}
            </a>
            <p className="title-item">{site.location}</p>
            {social.length ? (
              <ul className="mt-2 flex flex-wrap gap-3">
                {social.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={link.label}
                      title={link.label}
                      className="inline-flex h-[3.75rem] w-[3.75rem] items-center justify-center rounded-full border-[1.5px] border-emerald-100/60 text-[1.0625rem] font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-deep"
                    >
                      {link.short}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="grid gap-10 sm:grid-cols-3 lg:gap-24">
            <Column title="Company" links={company} />
            <Column
              title="Services"
              links={services.map((service) => ({
                href: `/services/${service.slug}`,
                label: service.title,
              }))}
            />
            <Column
              title="Expertise"
              links={industries.map((industry) => ({ href: "/#industries", label: industry.title }))}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-emerald-100/30 pt-7 text-[0.95rem] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.legalName}. All rights reserved.
          </p>
          <ul className="flex gap-6">
            <li>
              <Link href="/privacy" className="hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white">
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
