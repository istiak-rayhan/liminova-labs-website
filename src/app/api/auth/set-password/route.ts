import { NextResponse } from "next/server";
import { createAdminSession, hashPassword } from "@/lib/auth";
import { redeemInvite } from "@/lib/cms";
import { hashInvite } from "@/lib/invites";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** Chooses a password through a one-time link, then signs the person in. */
export async function POST(request: Request) {
  if (!rateLimit(`set-password:${clientKey(request)}`, 10).ok) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as {
    token?: unknown;
    password?: unknown;
  } | null;
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 10 || password.length > 200) {
    return NextResponse.json({ error: "Use at least 10 characters." }, { status: 400 });
  }
  try {
    const member = token ? await redeemInvite(hashInvite(token), hashPassword(password)) : null;
    if (!member?.email) {
      return NextResponse.json(
        { error: "This link has expired or was already used. Ask for a new one." },
        { status: 400 },
      );
    }
    await createAdminSession(member.email, member.role, member.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Set password failed", error);
    return NextResponse.json({ error: "Could not save the password. Try again." }, { status: 500 });
  }
}
