import Link from "next/link";
import { ChevronDown } from "lucide-react";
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

const columns = [
  { title: "Company", links: company },
  {
    title: "Services",
    links: services.map((service) => ({
      href: `/services/${service.slug}`,
      label: service.title,
    })),
  },
  {
    title: "Expertise",
    links: industries.map((industry) => ({ href: "/#industries", label: industry.title })),
  },
];

/** Phones: one closed row per group, so the footer stays about one screen tall. */
function FooterMenus() {
  return (
    <div className="border-b border-emerald-100/25 sm:hidden">
      {columns.map((column) => (
        <details key={column.title} className="group border-t border-emerald-100/25">
          <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between text-[1.0625rem] font-medium text-white [&::-webkit-details-marker]:hidden">
            {column.title}
            <ChevronDown
              aria-hidden="true"
              className="h-5 w-5 text-emerald-100 transition-transform group-open:rotate-180"
            />
          </summary>
          <ul className="pb-3">
            {column.links.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="flex min-h-11 items-center text-base text-emerald-100 hover:text-white"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

function FooterColumns() {
  return (
    <div className="hidden gap-10 sm:grid sm:grid-cols-3 lg:gap-24">
      {columns.map((column) => (
        <nav key={column.title} aria-label={column.title} className="flex flex-col gap-4">
          <p className="text-[1.0625rem] font-medium text-white">{column.title}</p>
          <ul className="flex flex-col gap-3">
            {column.links.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className="text-lg text-emerald-100 hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
  );
}

export default function Footer() {
  const social = getSocialLinks();

  return (
    <footer className="overflow-hidden bg-deep text-emerald-100">
      <div className="shell flex flex-col gap-7 pb-7 pt-10 sm:gap-12 sm:pb-10 sm:pt-16 lg:gap-14 lg:pt-24">
        <Link href="/#contact" aria-label="Start a project: send a brief" className="block">
          <span aria-hidden="true" className="display-giant block">
            <span className="text-grad-bright">Let&rsquo;s build.</span>
          </span>
        </Link>

        <div className="flex flex-col gap-7 sm:gap-14 lg:flex-row lg:justify-between lg:gap-20">
          <div className="flex flex-col items-start gap-3 sm:gap-5">
            <div className="flex items-center gap-3">
              <BrandLogo size={40} />
              <span className="font-display text-2xl font-semibold tracking-tight text-white">
                {site.name}
              </span>
            </div>
            <p className="text-base sm:text-lg">Digital transformation partner in Dhaka</p>
            <a href={`mailto:${site.email}`} className="title-card text-white hover:text-emerald-200">
              {site.email}
            </a>
            <p className="title-item hidden sm:block">{site.location}</p>
            {social.length ? (
              <ul className="mt-1 flex flex-wrap gap-2.5 sm:mt-2 sm:gap-3">
                {social.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={link.label}
                      title={link.label}
                      className="inline-flex h-12 w-12 items-center sm:h-[3.75rem] sm:w-[3.75rem] justify-center rounded-full border-[1.5px] border-emerald-100/60 text-[1.0625rem] font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-deep"
                    >
                      {link.short}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <FooterMenus />
          <FooterColumns />
        </div>

        <div className="flex flex-col gap-2 text-sm sm:flex-row sm:gap-3 sm:border-t sm:border-emerald-100/30 sm:pt-7 sm:text-[0.95rem] sm:items-center sm:justify-between">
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
