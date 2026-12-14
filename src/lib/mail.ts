import nodemailer from "nodemailer";
import { site } from "@/data/site";

/**
 * Google shows app passwords in four groups ("abcd efgh ijkl mnop"). People
 * paste them with the spaces, or with a stray newline, so both are removed.
 */
function credentials() {
  return {
    user: (process.env.EMAIL_USER ?? "").trim(),
    pass: (process.env.EMAIL_PASS ?? "").replace(/\s+/g, ""),
  };
}

/** True when the mail account is set in the environment. */
export function mailConfigured() {
  const { user, pass } = credentials();
  return Boolean(user && pass);
}

export function getTransport() {
  return nodemailer.createTransport({ service: "gmail", auth: credentials() });
}

/** "Liminova Labs <address>" so replies and inbox lists show the studio name. */
export function fromAddress() {
  return `${site.name} <${credentials().user}>`;
}

/** Where briefs and bookings are sent. */
export function teamInbox() {
  return (process.env.EMAIL_TO ?? "").trim() || site.email;
}

/** Signs in to the mail server without sending anything. */
export async function checkMailLogin(): Promise<{ ok: boolean; message: string }> {
  if (!mailConfigured()) {
    return { ok: false, message: "EMAIL_USER or EMAIL_PASS is missing in the Vercel settings." };
  }
  try {
    await getTransport().verify();
    return { ok: true, message: `Connected. Emails go out from ${credentials().user}.` };
  } catch (error) {
    console.error("Mail login check failed", error);
    const code = (error as { code?: string }).code;
    return {
      ok: false,
      message:
        code === "EAUTH"
          ? "Gmail refused the login. Check EMAIL_USER and EMAIL_PASS in Vercel, then redeploy."
          : "Could not reach the mail server. Try again in a minute.",
    };
  }
}

type Message = {
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
};

/** Sends a message and reports whether it went out. Never throws. */
export async function trySend(message: Message): Promise<boolean> {
  if (!mailConfigured()) {
    console.error("Mail not sent: EMAIL_USER or EMAIL_PASS is missing");
    return false;
  }
  try {
    await getTransport().sendMail({ from: fromAddress(), ...message });
    return true;
  } catch (error) {
    console.error("Mail not sent", error);
    return false;
  }
}
