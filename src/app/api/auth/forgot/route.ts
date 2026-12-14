import { after, NextResponse } from "next/server";
import { getCmsStore } from "@/lib/cms";
import { sendPasswordLink } from "@/lib/invites";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/**
 * Emails a reset link. The answer is the same whether or not the address
 * belongs to someone, and the mail goes out afterwards so timing gives
 * nothing away either.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const allowed =
    rateLimit(`forgot:${clientKey(request)}`, 5).ok && rateLimit(`forgot:${email}`, 3).ok;
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
  }
  if (email) {
    after(async () => {
      try {
        const store = await getCmsStore();
        const member = store.team.find((item) => item.active && item.email === email);
        if (member) await sendPasswordLink(member, member.passwordHash ? "reset" : "invite");
      } catch (error) {
        console.error("Reset link failed", error);
      }
    });
  }
  return NextResponse.json({ ok: true });
}
