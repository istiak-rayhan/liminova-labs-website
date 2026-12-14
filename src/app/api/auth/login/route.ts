import { NextResponse } from "next/server";
import { createAdminSession, verifyCredentials, verifyPassword } from "@/lib/auth";
import { getCmsStore, saveTeamMember } from "@/lib/cms";
import { clearLimit, clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required." }, { status: 400 });
    }

    const keys = [`login:${clientKey(request)}`, `login:${email}`];
    if (keys.some((key) => !rateLimit(key, 8).ok)) {
      return NextResponse.json(
        { error: "Too many attempts. Wait 15 minutes, then try again." },
        { status: 429 },
      );
    }

    if (verifyCredentials(email, password)) {
      keys.forEach(clearLimit);
      await createAdminSession(email, "leadership");
      return NextResponse.json({ ok: true });
    }

    const store = await getCmsStore();
    const member = store.team.find(
      (item) => item.active && item.email?.trim().toLowerCase() === email && item.passwordHash,
    );
    if (!member?.passwordHash || !verifyPassword(password, member.passwordHash)) {
      return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
    }
    keys.forEach(clearLimit);
    await createAdminSession(email, member.role, member.id);
    // Nice to have, so a failed write must not stop the sign-in.
    await saveTeamMember(member.id, { lastLoginAt: new Date().toISOString() }).catch(() => null);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "Login failed. Try again in a minute." }, { status: 500 });
  }
}
