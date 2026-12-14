import TrashList from "@/components/admin/TrashList";
import { getCmsStore } from "@/lib/cms";
import { requireArea } from "@/lib/guard";

export default async function AdminTrashPage() {
  await requireArea("trash");
  const store = await getCmsStore();
  // Only the summary goes to the browser, not the deleted record itself.
  return (
    <TrashList
      entries={(store.trash ?? []).map(({ id, kind, label, deletedAt, deletedBy }) => ({
        id,
        kind,
        label,
        deletedAt,
        deletedBy,
      }))}
    />
  );
}
