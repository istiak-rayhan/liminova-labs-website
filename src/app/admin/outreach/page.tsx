import OutreachDesk from "@/components/admin/OutreachDesk";
import { canDeleteOutreach, canSeeOutreachAccess } from "@/lib/access";
import { getCmsStore, getMailTemplates } from "@/lib/cms";
import { todayInDhaka } from "@/lib/finance";
import { requireArea } from "@/lib/guard";
import { mailConfigured } from "@/lib/mail";
import { site } from "@/data/site";

export default async function AdminOutreachPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string; show?: string; new?: string }>;
}) {
  const session = await requireArea("outreach");
  const params = await searchParams;
  const store = await getCmsStore();
  const seesAccess = canSeeOutreachAccess(session.role);
  const member = store.team.find((item) => item.id === session.memberId);

  return (
    <OutreachDesk
      key={`${params.open ?? ""}-${params.show ?? ""}-${params.new ?? ""}`}
      initialRows={
        seesAccess ? store.outreach : store.outreach.map((row) => ({ ...row, credentials: "" }))
      }
      today={todayInDhaka()}
      setup={{
        templates: await getMailTemplates(),
        mailReady: mailConfigured(),
        senderName: member?.name || "The Liminova Labs team",
        bookingUrl: `${site.url}/book`,
      }}
      canRemove={canDeleteOutreach(session.role)}
      seesAccess={seesAccess}
      openId={params.open}
      startFilter={params.show === "due" ? "due" : "all"}
      startNew={params.new === "1"}
    />
  );
}
