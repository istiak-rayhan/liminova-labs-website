import { NextResponse } from "next/server";
import { canView } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { restoreFromTrash } from "@/lib/cms";

/** Puts a deleted record back. */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canView(session.role, "trash")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof body?.id !== "string") {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }
  try {
    const problem = await restoreFromTrash(body.id, session.email);
    return problem
      ? NextResponse.json({ error: problem }, { status: 400 })
      : NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Restore failed", error);
    return NextResponse.json({ error: "Could not restore it. Try again." }, { status: 500 });
  }
}
