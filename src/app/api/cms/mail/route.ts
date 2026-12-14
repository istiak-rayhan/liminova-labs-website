import { NextResponse } from "next/server";
import { canEditLeads, canManageOutreach, canSeeOutreachAccess } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { addLeadEmail, addOutreachEmail, getCmsStore } from "@/lib/cms";
import { todayInDhaka } from "@/lib/finance";
import { checkMailLogin, mailConfigured, trySend } from "@/lib/mail";
import { site } from "@/data/site";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Checks that the mailbox login works. Sends nothing. */
export async function GET() {
  const session = await getAdminSession();
  if (!session || !canEditLeads(session.role)) return bad("Unauthorized", 401);
  return NextResponse.json(await checkMailLogin());
}

/** Emails a lead or a cold lead from the studio mailbox and records it on them. */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canEditLeads(session.role) || !canManageOutreach(session.role)) {
    return bad("Unauthorized", 401);
  }
  if (!mailConfigured()) return bad("Mail is not set up on this environment.", 503);

  const body = (await request.json().catch(() => null)) as {
    leadId?: string;
    outreachId?: string;
    subject?: string;
    body?: string;
    template?: string;
  } | null;
  const subject = body?.subject?.trim() ?? "";
  const text = body?.body?.trim() ?? "";
  if (!body || (!body.leadId && !body.outreachId)) return bad("Missing lead.");
  if (subject.length < 3 || subject.length > 200) {
    return bad("Write a subject (3 to 200 characters).");
  }
  if (text.length < 10 || text.length > 8000) {
    return bad("Write a message (10 to 8,000 characters).");
  }
  if (/\{\{\s*\w+\s*\}\}|\[write /i.test(`${subject}\n${text}`)) {
    return bad("The message still has a part to fill in, like {{name}} or [write …].");
  }

  let to: string | undefined;
  try {
    const store = await getCmsStore();
    to = body.leadId
      ? store.leads.find((item) => item.id === body.leadId)?.email
      : store.outreach.find((item) => item.id === body.outreachId)?.email;
  } catch {
    return bad("Could not reach the saved data. Nothing was sent.", 500);
  }
  if (to === undefined) return bad("Lead not found.", 404);
  if (!to) return bad("This lead has no email address yet.");

  const replyTo = process.env.EMAIL_USER?.trim() || site.email;
  if (!(await trySend({ to, replyTo, subject, text }))) {
    return bad("The mail server refused the message. Nothing was sent.", 502);
  }

  const record = {
    subject,
    body: text,
    sentAt: new Date().toISOString(),
    sentBy: session.email,
    template: body.template?.slice(0, 80) || undefined,
  };
  try {
    if (body.leadId) return NextResponse.json(await addLeadEmail(body.leadId, record));
    const row = await addOutreachEmail(body.outreachId!, record, todayInDhaka());
    const visible = row && !canSeeOutreachAccess(session.role) ? { ...row, credentials: "" } : row;
    return NextResponse.json(visible);
  } catch (error) {
    console.error("Email sent but not recorded", error);
    return bad(
      "The email was sent, but it could not be added to the history. Do not send it again.",
      500,
    );
  }
}
