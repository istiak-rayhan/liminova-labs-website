import { NextResponse } from "next/server";
import { canDeleteOutreach, canManageOutreach, canSeeOutreachAccess } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import {
  convertOutreachToLead,
  createOutreach,
  deleteOutreach,
  getCmsStore,
  updateOutreach,
} from "@/lib/cms";
import type { CmsOutreach } from "@/lib/cms-types";
import { readOutreachCsv, sanitizeOutreach, type OutreachDraft } from "@/lib/outreach";

const MAX_IMPORT = 500;

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canManageOutreach(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const seesAccess = canSeeOutreachAccess(session.role);
  const visible = (row: CmsOutreach) => (seesAccess ? row : { ...row, credentials: "" });

  try {
    const body = (await request.json()) as Record<string, unknown>;

    if (body.action === "import") {
      if (typeof body.csv !== "string" || body.csv.length > 1_000_000) {
        return NextResponse.json({ error: "The file is empty or over 1 MB." }, { status: 400 });
      }
      const store = await getCmsStore();
      const emails = new Set(store.outreach.map((row) => row.email.toLowerCase()).filter(Boolean));
      const { rows, skipped, error } = readOutreachCsv(body.csv, emails);
      if (error) return NextResponse.json({ error }, { status: 400 });
      if (rows.length > MAX_IMPORT) {
        return NextResponse.json({ error: `Import up to ${MAX_IMPORT} rows at a time.` }, { status: 400 });
      }
      const created = rows.length ? await createOutreach(rows) : [];
      return NextResponse.json({ created: created.map(visible), skipped });
    }

    if (body.action === "convert" && typeof body.id === "string") {
      const result = await convertOutreachToLead(body.id);
      if (!result) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
      return NextResponse.json({ row: visible(result.row), leadId: result.lead.id });
    }

    const draft = sanitizeOutreach(body);
    if ("error" in draft) return NextResponse.json({ error: draft.error }, { status: 400 });

    if (typeof body.id === "string") {
      const patch: Partial<OutreachDraft> = { ...draft };
      // Someone who cannot see the access notes must not blank them either.
      if (!seesAccess) delete patch.credentials;
      const saved = await updateOutreach(body.id, patch);
      if (!saved) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
      return NextResponse.json(visible(saved));
    }

    const [created] = await createOutreach([draft]);
    return NextResponse.json(visible(created));
  } catch (error) {
    console.error("Outreach save failed", error);
    return NextResponse.json({ error: "Could not save. Try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session || !canDeleteOutreach(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const removed = await deleteOutreach(id, session.email);
  if (!removed) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
