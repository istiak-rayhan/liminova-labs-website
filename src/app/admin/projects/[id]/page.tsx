import { notFound } from "next/navigation";
import ProjectDesk from "@/components/admin/ProjectDesk";
import { getCmsStore, withoutCommercial } from "@/lib/cms";
import { companyNames, projectBooks, todayInDhaka, treasuryOf } from "@/lib/finance";
import { requireArea } from "@/lib/guard";
import { capabilityOf, visibleProjects } from "@/lib/project-view";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default async function AdminProjectPage({ params, searchParams }: Props) {
  const session = await requireArea("projects");
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const store = await getCmsStore();
  const project = visibleProjects(store, session).find((item) => item.id === id);
  if (!project) notFound();

  const capability = capabilityOf(session);
  const manage = capability === "manage";
  const rates = treasuryOf(store);

  return (
    <ProjectDesk
      key={project.id}
      initialProject={manage ? project : withoutCommercial(project)}
      capability={capability}
      startTab={tab}
      money={
        manage
          ? {
              books: projectBooks(project, store.payouts, store.overhead ?? [], rates),
              rates,
              companies: companyNames(store.projects),
              team: store.team.map(({ id: memberId, name, active, defaultShare }) => ({
                id: memberId,
                name,
                active,
                defaultShare,
              })),
              today: todayInDhaka(),
            }
          : undefined
      }
      activity={manage ? (store.activity ?? []).filter((entry) => entry.projectId === id) : []}
    />
  );
}
