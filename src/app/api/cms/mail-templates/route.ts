import { NextResponse } from "next/server";
import { canEditLeads } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { deleteMailTemplate, getMailTemplates, upsertMailTemplate } from "@/lib/cms";

async function allowed() {
  const session = await getAdminSession();
  return session && canEditLeads(session.role) ? session : null;
}

export async function GET() {
  if (!(await allowed())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getMailTemplates());
}

export async function POST(request: Request) {
  if (!(await allowed())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    id?: string;
    name?: string;
    subject?: string;
    body?: string;
  } | null;
  const name = body?.name?.trim() ?? "";
  const subject = body?.subject?.trim() ?? "";
  const text = body?.body?.trim() ?? "";
  if (!name || name.length > 60) {
    return NextResponse.json({ error: "Give the template a name (up to 60 characters)." }, { status: 400 });
  }
  if (!subject || subject.length > 200) {
    return NextResponse.json({ error: "Write a subject (up to 200 characters)." }, { status: 400 });
  }
  if (text.length < 10 || text.length > 8000) {
    return NextResponse.json({ error: "Write a message (10 to 8,000 characters)." }, { status: 400 });
  }
  const saved = await upsertMailTemplate({ id: body?.id, name, subject, body: text });
  return NextResponse.json(saved);
}

export async function DELETE(request: Request) {
  if (!(await allowed())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  await deleteMailTemplate(id);
  return NextResponse.json({ ok: true });
}
