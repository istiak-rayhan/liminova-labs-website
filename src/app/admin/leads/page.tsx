import LeadBoard from "@/components/admin/LeadBoard";
import { canManageProjects, canManageTeam } from "@/lib/access";
import { getCmsStore, getMailTemplates } from "@/lib/cms";
import { requireArea } from "@/lib/guard";
import { mailConfigured } from "@/lib/mail";
import { site } from "@/data/site";

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ lead?: string; new?: string }>;
}) {
  const session = await requireArea("leads");
  const params = await searchParams;
  const store = await getCmsStore();
  const leads = [...(store.leads ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const member = session.memberId
    ? store.team.find((item) => item.id === session.memberId)
    : store.team.find((item) => item.email?.toLowerCase() === session.email.toLowerCase());

  return (
    <LeadBoard
      key={`${params.lead ?? ""}-${params.new ?? ""}`}
      initialLeads={leads}
      setup={{
        templates: await getMailTemplates(),
        mailReady: mailConfigured(),
        senderName: member?.name || "The Liminova Labs team",
        bookingUrl: `${site.url}/book`,
      }}
      canConvert={canManageProjects(session.role)}
      canDelete={canManageTeam(session.role)}
      openLeadId={params.lead}
      startNew={params.new === "1"}
    />
  );
}
