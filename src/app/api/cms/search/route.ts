import { NextResponse } from "next/server";
import { canSeePipeline, canView } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { getCmsStore } from "@/lib/cms";

type Hit = { title: string; detail: string; href: string };

/** Dashboard search across the areas the signed-in role may open. */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase();
  if (query.length < 2) return NextResponse.json({ groups: [] });

  const store = await getCmsStore();
  const has = (...values: (string | undefined)[]) =>
    values.some((value) => value?.toLowerCase().includes(query));
  const groups: { label: string; items: Hit[] }[] = [];

  if (canView(session.role, "leads")) {
    const items = (store.leads ?? [])
      .filter((lead) => has(lead.name, lead.company, lead.email, lead.projectType))
      .slice(0, 5)
      .map((lead) => ({
        title: lead.name,
        detail: `${lead.company} · ${lead.projectType}`,
        href: `/admin/leads?lead=${encodeURIComponent(lead.id)}`,
      }));
    if (items.length) groups.push({ label: "Leads", items });
  }

  if (canView(session.role, "outreach")) {
    const items = (store.outreach ?? [])
      .filter((row) => has(row.company, row.contactName, row.email))
      .slice(0, 5)
      .map((row) => ({
        title: row.company || row.contactName,
        detail: [row.contactName, row.email].filter(Boolean).join(" · "),
        href: `/admin/outreach?open=${encodeURIComponent(row.id)}`,
      }));
    if (items.length) groups.push({ label: "Cold outreach", items });
  }

  if (canView(session.role, "projects")) {
    const items = store.projects
      .filter((project) => canSeePipeline(session.role) || project.status !== "pipeline")
      .filter((project) => has(project.title, project.category, project.company))
      .slice(0, 5)
      .map((project) => ({
        title: project.title,
        detail: project.category,
        href: `/admin/projects/${encodeURIComponent(project.id)}`,
      }));
    if (items.length) groups.push({ label: "Projects", items });
  }

  if (canView(session.role, "team")) {
    const items = store.team
      .filter((member) => has(member.name, member.title, member.email))
      .slice(0, 5)
      .map((member) => ({ title: member.name, detail: member.title, href: "/admin/team" }));
    if (items.length) groups.push({ label: "People", items });
  }

  return NextResponse.json({ groups });
}
