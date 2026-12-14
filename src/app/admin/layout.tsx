import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { canView } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { todayInDhaka } from "@/lib/finance";
import { followUpDue } from "@/lib/outreach";
import { getCmsStore } from "@/lib/cms";
import type { CmsStore, TeamRole } from "@/lib/cms-types";
import AdminShell, { type ShellAlert } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const DAY = 24 * 60 * 60 * 1000;

function ago(iso: string, now: number) {
  const hours = Math.max(1, Math.round((now - new Date(iso).getTime()) / (60 * 60 * 1000)));
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/** Sidebar badges and bell items for the signed-in role. */
function shellData(role: TeamRole, store: CmsStore) {
  const now = Date.now();
  const alerts: ShellAlert[] = [];
  const counts = { leads: 0, outreach: 0 };

  if (canView(role, "leads")) {
    const fresh = (store.leads ?? []).filter((lead) => lead.stage === "new");
    counts.leads = fresh.length;
    for (const lead of fresh.slice(0, 5)) {
      const waiting = now - new Date(lead.createdAt).getTime() > DAY;
      alerts.push({
        title: waiting ? `Brief from ${lead.name} is unanswered` : `New brief from ${lead.name}`,
        detail: `${lead.company} · ${ago(lead.createdAt, now)}`,
        href: `/admin/leads?lead=${encodeURIComponent(lead.id)}`,
      });
    }
  }

  if (canView(role, "outreach")) {
    const today = todayInDhaka();
    counts.outreach = store.outreach.filter((row) => followUpDue(row, today)).length;
    if (counts.outreach > 0) {
      alerts.push({
        title: `${counts.outreach} cold-outreach follow-up${counts.outreach === 1 ? "" : "s"} due`,
        detail: "Their date has come, or the first mail got no reply",
        href: "/admin/outreach?show=due",
      });
    }
  }

  return { alerts, counts };
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/login");

  const store = await getCmsStore();
  const member = session.memberId
    ? store.team.find((item) => item.id === session.memberId)
    : store.team.find((item) => item.email?.toLowerCase() === session.email.toLowerCase());
  const { alerts, counts } = shellData(session.role, store);

  return (
    <AdminShell
      email={session.email}
      role={session.role}
      name={member?.name || "Liminova Labs"}
      counts={counts}
      alerts={alerts}
    >
      {children}
    </AdminShell>
  );
}
