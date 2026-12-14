import { NextResponse } from "next/server";
import { canEditLeads, canManageProjects, canManageTeam } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { convertLeadToProject, createLead, deleteLead, updateLead } from "@/lib/cms";
import type { LeadStage } from "@/lib/cms-types";

const stages = new Set<LeadStage>(["new", "contacted", "call", "proposal", "won", "lost"]);

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canEditLeads(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    id?: string;
    stage?: LeadStage;
    notes?: string;
    action?: string;
  };
  if (!body.id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }
  if (body.action === "convert") {
    if (!canManageProjects(session.role)) {
      return NextResponse.json({ error: "Only leadership can start a project." }, { status: 401 });
    }
    const result = await convertLeadToProject(body.id, session.email);
    if (!result) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    return NextResponse.json({ lead: result.lead, projectId: result.project.id });
  }
  if (body.stage && !stages.has(body.stage)) {
    return NextResponse.json({ error: "Unknown stage." }, { status: 400 });
  }

  const saved = await updateLead(body.id, {
    ...(body.stage ? { stage: body.stage } : {}),
    ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
  });
  if (!saved) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }
  return NextResponse.json(saved);
}

/** Adds a lead by hand (met at an event, referred, came in by phone). */
export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session || !canEditLeads(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = (key: string, max: number) =>
    typeof body?.[key] === "string" ? (body[key] as string).trim().slice(0, max) : "";
  const name = text("name", 100);
  const email = text("email", 200);
  const company = text("company", 120);
  const message = text("message", 4000);
  if (name.length < 2) return NextResponse.json({ error: "Enter a name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (!company) return NextResponse.json({ error: "Enter a company." }, { status: 400 });
  if (message.length < 5) {
    return NextResponse.json({ error: "Say what they asked for." }, { status: 400 });
  }
  const lead = await createLead({
    name,
    email,
    company,
    projectType: text("projectType", 60) || "Not sure yet",
    budget: "Exploring",
    timeline: "Exploring",
    message,
  });
  return NextResponse.json(lead);
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session || !canManageTeam(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }
  const removed = await deleteLead(id, session.email);
  if (!removed) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
