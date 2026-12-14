import { NextResponse } from "next/server";
import { canEditLeads } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { addLeadEmail, getCmsStore } from "@/lib/cms";
import { checkMailLogin, fromAddress, getTransport, mailConfigured } from "@/lib/mail";
import { site } from "@/data/site";

/** Checks that the mailbox login works. Sends nothing. */
export async function GET() {
  const session = await getAdminSession();
  if (!session || !canEditLeads(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await checkMailLogin());
}

/** Sends an email to a lead from the studio mailbox and records it on the lead. */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canEditLeads(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!mailConfigured()) {
    return NextResponse.json(
      { error: "Mail is not set up on this environment." },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    leadId?: string;
    subject?: string;
    body?: string;
    template?: string;
  } | null;
  const subject = body?.subject?.trim() ?? "";
  const text = body?.body?.trim() ?? "";
  if (!body?.leadId) return NextResponse.json({ error: "Missing lead." }, { status: 400 });
  if (subject.length < 3 || subject.length > 200) {
    return NextResponse.json({ error: "Write a subject (3 to 200 characters)." }, { status: 400 });
  }
  if (text.length < 10 || text.length > 8000) {
    return NextResponse.json({ error: "Write a message (10 to 8,000 characters)." }, { status: 400 });
  }
  if (/\{\{\s*\w+\s*\}\}/.test(`${subject}\n${text}`)) {
    return NextResponse.json(
      { error: "The message still has an unfilled placeholder like {{name}}." },
      { status: 400 },
    );
  }

  const store = await getCmsStore();
  const lead = store.leads.find((item) => item.id === body.leadId);
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });

  try {
    await getTransport().sendMail({
      from: fromAddress(),
      to: lead.email,
      replyTo: process.env.EMAIL_USER || site.email,
      subject,
      text,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "The mail server refused the message. Nothing was sent." },
      { status: 502 },
    );
  }

  const saved = await addLeadEmail(lead.id, {
    subject,
    body: text,
    sentAt: new Date().toISOString(),
    sentBy: session.email,
    template: body.template?.slice(0, 80) || undefined,
  });
  return NextResponse.json(saved);
}
