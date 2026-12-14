import TreasuryDesk from "@/components/admin/TreasuryDesk";
import { getCmsStore, toPublicTeamMember } from "@/lib/cms";
import { todayInDhaka, treasuryOf } from "@/lib/finance";
import { requireArea } from "@/lib/guard";

export default async function AdminBusinessPage() {
  await requireArea("business");
  const store = await getCmsStore();

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <p className="max-w-2xl text-[0.95rem] text-slate-600">
        Contracts, collections, payouts, costs and reserves. Totals are in taka at the rates under
        Rules. Leadership only.
      </p>
      <TreasuryDesk
        initialProjects={store.projects}
        initialTeam={store.team.map(toPublicTeamMember)}
        initialOverhead={store.overhead ?? []}
        initialInvestments={store.investments ?? []}
        initialPayouts={store.payouts ?? []}
        initialSettings={treasuryOf(store)}
        today={todayInDhaka()}
      />
    </div>
  );
}
