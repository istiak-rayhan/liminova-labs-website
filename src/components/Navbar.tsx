"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { PillLink } from "@/components/ui";
import { getBookingHref, site } from "@/data/site";
import { services } from "@/data/services";
import { industries } from "@/data/proof";

type MenuItem = { href: string; label: string; note?: string };
type NavEntry = { label: string; href?: string; items?: MenuItem[] };

const nav: NavEntry[] = [
  { label: "Work", href: "/portfolio" },
  {
    label: "Services",
    items: [
      ...services.map((service) => ({
        href: `/services/${service.slug}`,
        label: service.title,
        note: service.eyebrow,
      })),
      { href: "/services", label: "All services" },
    ],
  },
  {
    label: "Company",
    items: [
      { href: "/about", label: "About" },
      { href: "/#process", label: "How we work" },
      { href: "/faq", label: "FAQ" },
      { href: "/#contact", label: "Send a brief" },
    ],
  },
  {
    label: "Expertise",
    items: industries.map((industry) => ({ href: "/#industries", label: industry.title })),
  },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(null);
        setOpen(false);
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) setMenu(null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  const closeAll = () => {
    setMenu(null);
    setOpen(false);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-3">
      <div ref={barRef} className="shell relative">
        <nav
          aria-label="Main"
          className={`flex items-center justify-between rounded-full border border-line bg-white/90 py-2 pl-5 pr-2 backdrop-blur-md transition-shadow lg:pl-7 ${scrolled ? "shadow-[0_18px_40px_-24px_rgba(5,59,46,0.45)]" : ""}`}
        >
          <Link href="/" className="flex items-center gap-3" onClick={closeAll}>
            <BrandLogo size={38} priority />
            <span className="font-display text-xl font-semibold tracking-tight text-ink lg:text-2xl">
              {site.name}
            </span>
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {nav.map((entry) =>
              entry.href ? (
                <li key={entry.label}>
                  <Link
                    href={entry.href}
                    className="inline-flex h-11 items-center rounded-full px-4 text-[1.0625rem] font-medium text-ink hover:bg-mint"
                  >
                    {entry.label}
                  </Link>
                </li>
              ) : (
                <li
                  key={entry.label}
                  className="relative"
                  onMouseEnter={() => setMenu(entry.label)}
                  onMouseLeave={() => setMenu((current) => (current === entry.label ? null : current))}
                >
                  <button
                    type="button"
                    aria-expanded={menu === entry.label}
                    aria-controls={`menu-${entry.label}`}
                    onClick={() => setMenu((current) => (current === entry.label ? null : entry.label))}
                    className={`inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[1.0625rem] font-medium text-ink hover:bg-mint ${menu === entry.label ? "bg-mint" : ""}`}
                  >
                    {entry.label}
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 transition-transform ${menu === entry.label ? "rotate-180" : ""}`}
                    />
                  </button>
                  <div
                    id={`menu-${entry.label}`}
                    hidden={menu !== entry.label}
                    className="absolute left-1/2 top-full w-80 -translate-x-1/2 pt-3"
                  >
                    <ul className="rounded-3xl border border-line bg-white p-2 shadow-[0_28px_60px_-28px_rgba(5,59,46,0.5)]">
                      {entry.items?.map((item) => (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={closeAll}
                            className="flex min-h-12 items-center justify-between gap-4 rounded-2xl px-4 py-2.5 text-base font-medium text-ink hover:bg-mint"
                          >
                            {item.label}
                            {item.note ? (
                              <span className="text-sm font-normal text-muted">{item.note}</span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ),
            )}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-full px-4 text-[1.0625rem] font-medium text-ink hover:bg-mint"
            >
              Log in
            </Link>
            <PillLink href={getBookingHref()} size="sm" event="cta_book_nav">
              Book a consultation
            </PillLink>
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>

        {open ? (
          <div
            id="mobile-nav"
            className="mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-3xl border border-line bg-white p-3 shadow-[0_28px_60px_-28px_rgba(5,59,46,0.5)] lg:hidden"
          >
            {nav.map((entry) =>
              entry.href ? (
                <Link
                  key={entry.label}
                  href={entry.href}
                  onClick={closeAll}
                  className="flex min-h-12 items-center rounded-2xl px-4 text-lg font-medium text-ink"
                >
                  {entry.label}
                </Link>
              ) : (
                <details key={entry.label} className="group rounded-2xl">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-2xl px-4 text-lg font-medium text-ink">
                    {entry.label}
                    <ChevronDown aria-hidden="true" className="h-5 w-5 transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="pb-2 pl-3">
                    {entry.items?.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          onClick={closeAll}
                          className="flex min-h-11 items-center rounded-xl px-4 text-base text-body"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ),
            )}
            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
              <Link
                href="/login"
                onClick={closeAll}
                className="flex min-h-12 items-center rounded-2xl px-4 text-lg font-medium text-ink"
              >
                Log in
              </Link>
              <PillLink
                href={getBookingHref()}
                event="cta_book_nav_mobile"
                className="w-full justify-between"
              >
                Book a consultation
              </PillLink>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
