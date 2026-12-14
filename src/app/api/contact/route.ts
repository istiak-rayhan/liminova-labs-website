import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/contact-schema";
import { checkAttachment, safeAttachmentName } from "@/lib/attachment";
import { createLead } from "@/lib/cms";
import { teamInbox, trySend } from "@/lib/mail";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { site } from "@/data/site";

/** The form posts multipart data (so a file can ride along); JSON is still accepted. */
async function readSubmission(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (!type.includes("multipart/form-data")) {
    return { body: (await request.json()) as Record<string, unknown>, file: null as File | null };
  }
  const form = await request.formData();
  const body: Record<string, unknown> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") body[key] = value;
  }
  body.consent = body.consent === "true" || body.consent === "on";
  const upload = form.get("attachment");
  return { body, file: upload instanceof File && upload.size > 0 ? upload : null };
}

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request));
    if (!limited.ok) {
      return NextResponse.json(
        { success: false, error: "Too many messages. Try again later." },
        { status: 429 },
      );
    }

    const { body, file } = await readSubmission(request);

    if (typeof body.website === "string" && body.website.length > 0) {
      return NextResponse.json({ success: true, message: "Received." }, { status: 200 });
    }

    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid submission.";
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }

    if (file) {
      const problem = checkAttachment(file);
      if (problem) {
        return NextResponse.json({ success: false, error: problem }, { status: 400 });
      }
    }

    const data = parsed.data;
    const attachmentName = file ? safeAttachmentName(file.name) : "";

    const teamMail = await trySend({
      to: teamInbox(),
      replyTo: data.email,
      subject: `New Liminova Labs inquiry from ${data.name} (${data.company})`,
      text: [
        `Name: ${data.name}`,
        `Email: ${data.email}`,
        `Company: ${data.company}`,
        `Project type: ${data.projectType}`,
        `Budget: ${data.budget}`,
        `Timeline: ${data.timeline}`,
        attachmentName ? `Attachment: ${attachmentName}` : "Attachment: none",
        "",
        "Project details:",
        data.message,
      ].join("\n"),
      attachments: file
        ? [
            {
              filename: attachmentName,
              content: Buffer.from(await file.arrayBuffer()),
              contentType: file.type,
            },
          ]
        : undefined,
    });

    // The dashboard is the record of truth, so the lead says what really
    // happened to the file and whether the team was emailed.
    const notes = [
      attachmentName
        ? teamMail
          ? `Attachment: ${attachmentName} (sent to the team inbox)`
          : `Attachment: ${attachmentName} (NOT delivered, ask for it again)`
        : "",
      teamMail ? "" : "The notification email could not be sent for this brief.",
    ].filter(Boolean);

    const lead = {
      name: data.name,
      email: data.email,
      company: data.company,
      projectType: data.projectType,
      budget: data.budget,
      timeline: data.timeline,
      message: notes.length ? `${data.message}\n\n${notes.join("\n")}` : data.message,
    };
    try {
      await createLead(lead);
    } catch (error) {
      console.error("Brief not saved in the dashboard", error);
      // The team has it by email, so it did arrive. Otherwise it is lost.
      if (!teamMail) throw error;
    }

    if (teamMail) {
      await trySend({
        to: data.email,
        replyTo: site.email,
        subject: `We received your brief — ${site.name}`,
        text: `Hi ${data.name},\n\nThanks for writing to ${site.name}. ${site.responseSla}\n\nIf you would rather pick a time, use ${site.url}/book.\n\n— ${site.name}`,
      });
    }

    // The brief is saved, so the visitor is told it arrived even when the
    // notification failed. Only a lost attachment needs something from them.
    return NextResponse.json({
      success: true,
      attachmentLost: Boolean(attachmentName) && !teamMail,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: `Your brief was not saved. Please write to ${site.email}.` }, { status: 500 });
  }
}
