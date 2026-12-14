import { NextResponse } from "next/server";
import { canManageTeam, roleOrder } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { deleteTeamMember, getCmsStore, saveTeamMember, toPublicTeamMember } from "@/lib/cms";
import type { CmsTeamMember, TeamRole } from "@/lib/cms-types";
import { sendPasswordLink } from "@/lib/invites";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canManageTeam(session.role)) return bad("Unauthorized", 401);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id : "";
    const store = await getCmsStore();
    const existing = store.team.find((member) => member.id === id);

    if (body.action === "invite") {
      if (!existing) return bad("Person not found.", 404);
      if (!existing.email) return bad("Add a login email first.");
      if (!existing.active) return bad("Turn the account on first.");
      const { member, link, emailed } = await sendPasswordLink(
        existing,
        existing.passwordHash ? "reset" : "invite",
      );
      return NextResponse.json({ member: toPublicTeamMember(member), link, emailed });
    }

    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
    const role = roleOrder.find((item) => item === body.role) as TeamRole | undefined;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const active = body.active !== false;
    if (!name || !role) return bad("Name and role are required.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Enter a valid email.");
    if (email && store.team.some((member) => member.id !== id && member.email === email)) {
      return bad("That email is already used.");
    }
    if (existing && existing.id === session.memberId && (!active || role !== "leadership")) {
      return bad("You cannot turn off or lower your own account.");
    }

    const patch: Partial<CmsTeamMember> = {
      name,
      role,
      title: typeof body.title === "string" ? body.title.trim().slice(0, 120) : "",
      focus: typeof body.focus === "string" ? body.focus.trim().slice(0, 600) : "",
      active,
      email: email || undefined,
    };
    // A new address or a switched-off account must not keep an old sign-in.
    if (existing && (!active || existing.email !== patch.email)) {
      patch.sessionsFrom = new Date().toISOString();
      patch.inviteHash = undefined;
      patch.inviteExpiresAt = undefined;
    }
    const saved = await saveTeamMember(
      existing?.id ?? `team_${crypto.randomUUID().slice(0, 12)}`,
      patch,
      true,
    );
    if (!saved) return bad("Person not found.", 404);
    return NextResponse.json({ member: toPublicTeamMember(saved) });
  } catch (error) {
    console.error("Team save failed", error);
    return bad("Could not save. Try again.", 500);
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session || !canManageTeam(session.role)) return bad("Unauthorized", 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return bad("Missing id.");
  if (id === session.memberId) return bad("You cannot delete your own account.");
  const removed = await deleteTeamMember(id, session.email);
  return removed ? NextResponse.json({ ok: true }) : bad("Person not found.", 404);
}
