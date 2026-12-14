"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronsUpDown,
  ExternalLink,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { canManageProjects, canView, roleLabels, type DashboardArea } from "@/lib/access";
import type { TeamRole } from "@/lib/cms-types";
import BrandLogo from "@/components/BrandLogo";

export type ShellAlert = { title: string; detail: string; href: string };

type NavLink = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  area: DashboardArea;
  badge?: "leads" | "outreach";
};

const links: NavLink[] = [
  { href: "/admin", label: "Today", icon: LayoutDashboard, area: "overview" },
  { href: "/admin/leads", label: "Leads", icon: Inbox, area: "leads", badge: "leads" },
  { href: "/admin/outreach", label: "Cold outreach", icon: Send, area: "outreach", badge: "outreach" },
  { href: "/admin/mail", label: "Mail templates", icon: Mail, area: "leads" },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban, area: "projects" },
  { href: "/admin/business", label: "Treasury", icon: Wallet, area: "business" },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, area: "reports" },
  { href: "/admin/team", label: "People", icon: Users, area: "team" },
  { href: "/admin/search", label: "Search listing", icon: Search, area: "search" },
  { href: "/admin/trash", label: "Recently deleted", icon: Trash2, area: "trash" },
];

const groups: { label: string; hrefs: string[] }[] = [
  { label: "", hrefs: ["/admin"] },
  { label: "Business development", hrefs: ["/admin/leads", "/admin/outreach", "/admin/mail"] },
  { label: "Delivery", hrefs: ["/admin/projects"] },
  { label: "Company", hrefs: ["/admin/business", "/admin/reports", "/admin/team", "/admin/trash"] },
  { label: "Website", hrefs: ["/admin/search"] },
];

type SearchGroup = { label: string; items: { title: string; detail: string; href: string }[] };

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export default function AdminShell({
  email,
  role,
  name,
  counts,
  alerts,
  children,
}: {
  email: string;
  role: TeamRole;
  name: string;
  counts: { leads: number; outreach: number };
  alerts: ShellAlert[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState<"account" | "new" | "bell" | "search" | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchGroup[] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);

  const visible = links.filter((link) => canView(role, link.area));
  const sections = groups
    .map((group) => ({
      label: group.label,
      links: visible.filter((link) => group.hrefs.includes(link.href)),
    }))
    .filter((group) => group.links.length > 0);
  const current = visible.find((link) => isActive(pathname, link.href));

  const newItems = [
    canView(role, "leads") ? { href: "/admin/leads?new=1", label: "Lead" } : null,
    canView(role, "outreach") ? { href: "/admin/outreach?new=1", label: "Cold lead" } : null,
    canManageProjects(role) ? { href: "/admin/projects?new=1", label: "Project" } : null,
    canView(role, "leads") ? { href: "/admin/mail", label: "Mail template" } : null,
  ].filter((item): item is { href: string; label: string } => item !== null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setMenu(null);
        setDrawer(false);
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (chromeRef.current && !(event.target as HTMLElement).closest("[data-menu]")) setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/cms/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (response.ok) setResults((await response.json()).groups as SearchGroup[]);
      } catch {
        // A newer keystroke cancelled this request.
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const go = () => {
    setMenu(null);
    setDrawer(false);
  };

  const sidebar = (
    <div className="flex h-full flex-col gap-5 bg-white px-3 py-4">
      <div className="flex items-center justify-between pl-2">
        <Link href="/admin" onClick={go} className="flex min-h-11 items-center gap-2.5">
          <BrandLogo size={32} />
          <span className="font-display text-[1.0625rem] font-semibold tracking-tight text-ink">
            Liminova Labs
          </span>
        </Link>
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setDrawer(false)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto">
        {sections.map((section) => (
          <div key={section.label || "top"} className="pb-3">
            {section.label ? (
              <p className="px-3 pb-1.5 pt-2 text-xs font-semibold text-slate-500">{section.label}</p>
            ) : null}
            <ul className="flex flex-col gap-0.5">
              {section.links.map((link) => {
                const Icon = link.icon;
                const active = isActive(pathname, link.href);
                const badge = link.badge ? counts[link.badge] : 0;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={go}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] transition-colors ${
                        active
                          ? "bg-[#ddf3e6] font-semibold text-ink"
                          : "font-medium text-slate-700 hover:bg-slate-100 hover:text-ink"
                      }`}
                    >
                      <Icon aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" />
                      {link.label}
                      {badge > 0 ? (
                        <span
                          className={`ml-auto inline-flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
                            link.badge === "leads"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {badge}
                          <span className="sr-only">
                            {link.badge === "leads" ? " new" : " follow-ups due"}
                          </span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative" data-menu>
        {menu === "account" ? (
          <div className="absolute inset-x-0 bottom-full mb-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(11,18,32,0.3)]">
            <p className="truncate px-3 py-2 text-sm text-slate-500">{email}</p>
            <Link
              href="/"
              onClick={go}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium text-slate-700 hover:bg-slate-100"
            >
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
              View site
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl border-t border-slate-100 px-3 text-[0.95rem] font-medium text-red-700 hover:bg-red-50"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              Log out
            </button>
          </div>
        ) : null}
        <button
          type="button"
          aria-expanded={menu === "account"}
          onClick={() => setMenu((value) => (value === "account" ? null : "account"))}
          className="flex min-h-[3.75rem] w-full items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 text-left hover:bg-slate-50"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-xs font-semibold text-white"
          >
            {name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join("")}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-ink">{name}</span>
            <span className="text-[0.8125rem] text-slate-500">{roleLabels[role]}</span>
          </span>
          <ChevronsUpDown aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-slate-500" />
        </button>
      </div>
    </div>
  );

  return (
    <div ref={chromeRef} data-dashboard className="flex h-dvh overflow-hidden bg-[#f4f6f3] text-slate-800">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">{sidebar}</aside>

      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawer(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <aside className="absolute inset-y-0 left-0 w-[min(20rem,86vw)] shadow-2xl">{sidebar}</aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-2.5 sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawer(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-ink lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <p className="font-display text-xl font-semibold tracking-tight text-ink">
            {current?.label ?? "Dashboard"}
          </p>

          <div className="relative order-last w-full sm:order-none sm:w-auto sm:max-w-md sm:flex-1" data-menu>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-slate-500"
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setMenu("search");
              }}
              onFocus={() => setMenu("search")}
              aria-label="Search leads, projects and people"
              placeholder="Search leads, projects, people"
              className="h-11 w-full rounded-full border border-slate-200 bg-[#f4f6f3] pl-11 pr-20 text-[0.95rem] text-ink outline-none placeholder:text-slate-500 focus:border-brand focus:bg-white"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-medium text-slate-500 sm:block">
              Ctrl K
            </kbd>
            {menu === "search" && query.trim().length >= 2 && results ? (
              <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-[60dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_18px_40px_-14px_rgba(11,18,32,0.3)]">
                {results.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">Nothing matches “{query.trim()}”.</p>
                ) : (
                  results.map((group) => (
                    <div key={group.label} className="pb-1">
                      <p className="px-3 pb-1 pt-2 text-xs font-semibold text-slate-500">{group.label}</p>
                      {group.items.map((item) => (
                        <Link
                          key={`${item.href}-${item.title}`}
                          href={item.href}
                          onClick={() => {
                            go();
                            setQuery("");
                          }}
                          className="flex min-h-11 flex-col justify-center rounded-xl px-3 py-1.5 hover:bg-slate-100"
                        >
                          <span className="text-[0.95rem] font-medium text-ink">{item.title}</span>
                          <span className="truncate text-[0.8125rem] text-slate-500">{item.detail}</span>
                        </Link>
                      ))}
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            {newItems.length ? (
              <div className="relative" data-menu>
                <button
                  type="button"
                  aria-expanded={menu === "new"}
                  onClick={() => setMenu((value) => (value === "new" ? null : "new"))}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-ink pl-3.5 pr-4 text-[0.95rem] font-medium text-white hover:bg-slate-800"
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  New
                </button>
                {menu === "new" ? (
                  <div className="absolute right-0 top-full z-30 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(11,18,32,0.3)]">
                    {newItems.map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={go}
                        className="flex min-h-11 items-center rounded-xl px-3 text-[0.95rem] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="relative" data-menu>
              <button
                type="button"
                aria-expanded={menu === "bell"}
                aria-label={alerts.length ? `Notifications, ${alerts.length} waiting` : "Notifications"}
                onClick={() => setMenu((value) => (value === "bell" ? null : "bell"))}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-slate-100"
              >
                <Bell aria-hidden="true" className="h-5 w-5" />
                {alerts.length ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600"
                  />
                ) : null}
              </button>
              {menu === "bell" ? (
                <div className="absolute right-0 top-full z-30 mt-2 w-[min(22rem,88vw)] rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_18px_40px_-14px_rgba(11,18,32,0.3)]">
                  {alerts.length === 0 ? (
                    <p className="px-3 py-3 text-sm text-slate-500">Nothing is waiting on you.</p>
                  ) : (
                    alerts.map((alert) => (
                      <Link
                        key={`${alert.href}-${alert.title}`}
                        href={alert.href}
                        onClick={go}
                        className="flex min-h-11 flex-col justify-center rounded-xl px-3 py-2 hover:bg-slate-100"
                      >
                        <span className="text-[0.95rem] font-medium text-ink">{alert.title}</span>
                        <span className="text-[0.8125rem] text-slate-500">{alert.detail}</span>
                      </Link>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="relative min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
