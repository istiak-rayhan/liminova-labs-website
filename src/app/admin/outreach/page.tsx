import OutreachDesk from "@/components/admin/OutreachDesk";
import { canDeleteOutreach } from "@/lib/access";
import { getCmsStore } from "@/lib/cms";
import { requireArea } from "@/lib/guard";

export default async function AdminOutreachPage() {
  const session = await requireArea("outreach");
  const store = await getCmsStore();
  const leads = [...(store.outreach ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return <OutreachDesk initialLeads={leads} canRemove={canDeleteOutreach(session.role)} />;
}
