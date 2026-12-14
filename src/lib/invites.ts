import { createHash, randomBytes } from "crypto";
import { saveTeamMember } from "@/lib/cms";
import type { CmsTeamMember } from "@/lib/cms-types";
import { trySend } from "@/lib/mail";
import { site } from "@/data/site";

const HOURS = { invite: 72, reset: 2 } as const;

export function hashInvite(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Makes a one-time link for choosing a password and emails it. Only a hash is
 * stored. The token sits after "#", so it never reaches server or proxy logs.
 */
export async function sendPasswordLink(member: CmsTeamMember, kind: "invite" | "reset") {
  const token = randomBytes(32).toString("base64url");
  const saved = await saveTeamMember(member.id, {
    inviteHash: hashInvite(token),
    inviteExpiresAt: new Date(Date.now() + HOURS[kind] * 60 * 60 * 1000).toISOString(),
  });
  if (!saved?.email) throw new Error("This person has no login email");

  const link = `${site.url}/set-password#${token}`;
  const first = saved.name.trim().split(/\s+/)[0] || "there";
  const emailed = await trySend({
    to: saved.email,
    replyTo: site.email,
    subject:
      kind === "invite"
        ? `Your ${site.name} dashboard login`
        : `Reset your ${site.name} dashboard password`,
    text:
      kind === "invite"
        ? `Hi ${first},\n\nYou have been added to the ${site.name} dashboard. Choose your password here:\n\n${link}\n\nThe link works once and expires in 3 days. Afterwards, sign in at ${site.url}/login with this email address.\n\n— ${site.name}`
        : `Hi ${first},\n\nChoose a new password for the ${site.name} dashboard here:\n\n${link}\n\nThe link works once and expires in 2 hours. If you did not ask for this, ignore this email and your password stays the same.\n\n— ${site.name}`,
  });
  return { member: saved, link, emailed };
}
