import TreasuryDesk from "@/components/admin/TreasuryDesk";
import { getCmsStore, toPublicTeamMember } from "@/lib/cms";
import { treasuryOf } from "@/lib/finance";
import { requireArea } from "@/lib/guard";

export default async function AdminBusinessPage() {
  await requireArea("business");
  const store = await getCmsStore();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-slate-900">Treasury</h1>
        <p className="mt-1 max-w-2xl text-slate-500">
          The books for Liminova Labs. Contracts, collections, payouts, costs, and the reserves you set aside. Totals are in taka at the rates under Rules. Leadership only.
        </p>
      </div>
      <TreasuryDesk
        initialProjects={store.projects}
        initialTeam={store.team.map(toPublicTeamMember)}
        initialOverhead={store.overhead ?? []}
        initialInvestments={store.investments ?? []}
        initialPayouts={store.payouts ?? []}
        initialSettings={treasuryOf(store)}
      />
    </div>
  );
}
