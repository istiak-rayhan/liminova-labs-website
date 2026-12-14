import TeamManager from "@/components/admin/TeamManager";
import { getCmsStore, toPublicTeamMember } from "@/lib/cms";
import { requireArea } from "@/lib/guard";

export default async function AdminTeamPage() {
  const session = await requireArea("team");
  const store = await getCmsStore();
  const projectCounts: Record<string, number> = {};
  for (const project of store.projects) {
    for (const share of project.shares ?? []) {
      projectCounts[share.memberId] = (projectCounts[share.memberId] ?? 0) + 1;
    }
  }
  return (
    <TeamManager
      initialTeam={store.team.map(toPublicTeamMember)}
      ownId={session.memberId}
      projectCounts={projectCounts}
    />
  );
}
