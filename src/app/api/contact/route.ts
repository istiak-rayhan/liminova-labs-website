import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { contactSchema } from "@/lib/contact-schema";
import { checkAttachment, safeAttachmentName } from "@/lib/attachment";
import { createLead } from "@/lib/cms";
import { rateLimit } from "@/lib/rate-limit";
import { site } from "@/data/site";

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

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

    await createLead({
      name: data.name,
      email: data.email,
      company: data.company,
      projectType: data.projectType,
      budget: data.budget,
      timeline: data.timeline,
      message: attachmentName
        ? `${data.message}\n\nAttachment: ${attachmentName} (sent to the team inbox)`
        : data.message,
    });

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error("Contact form missing EMAIL_USER or EMAIL_PASS");
      return NextResponse.json(
        { success: false, error: "Mail is not configured on this environment." },
        { status: 500 },
      );
    }

    const inbox = process.env.EMAIL_TO || site.email;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const text = [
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
    ].join("\n");

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: inbox,
      replyTo: data.email,
      subject: `New Liminova Labs inquiry from ${data.name} (${data.company})`,
      text,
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

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: data.email,
      replyTo: site.email,
      subject: `We received your brief — ${site.name}`,
      text: `Hi ${data.name},\n\nThanks for writing to ${site.name}. ${site.responseSla}\n\nIf you would rather pick a time, use ${site.url}/book.\n\n— ${site.name}`,
    });

    return NextResponse.json({ success: true, message: "Email sent successfully!" }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: "Failed to send email." }, { status: 500 });
  }
}
