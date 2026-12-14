import ProjectList from "@/components/admin/ProjectList";
import { canManageProjects } from "@/lib/access";
import { getCmsStore } from "@/lib/cms";
import { finalizedOf, receivedInOwnCurrency, treasuryOf } from "@/lib/finance";
import { requireArea } from "@/lib/guard";
import { visibleProjects } from "@/lib/project-view";
import type { ProjectStatus } from "@/lib/cms-types";

type Props = {
  searchParams: Promise<{ status?: string; new?: string }>;
};

export default async function AdminProjectsPage({ searchParams }: Props) {
  const session = await requireArea("projects");
  const params = await searchParams;
  const store = await getCmsStore();
  const manage = canManageProjects(session.role);
  const rates = treasuryOf(store);
  const status = (["pipeline", "ongoing", "completed"] as ProjectStatus[]).find(
    (item) => item === params.status && (manage || item !== "pipeline"),
  );

  return (
    <ProjectList
      key={`${status ?? ""}-${params.new ?? ""}`}
      rows={visibleProjects(store, session).map((project) => ({
        id: project.id,
        title: project.title,
        subtitle: (manage && project.company?.trim()) || project.category,
        cover: project.images[0] ?? "",
        status: project.status,
        completion: project.completion ?? 0,
        nextAction: project.nextAction ?? "",
        openTasks: (project.tasks ?? []).filter((task) => !task.done).length,
        published: project.published,
        featured: project.featured,
        money: manage
          ? {
              contract: finalizedOf(project),
              received: receivedInOwnCurrency(project, rates),
              currency: project.valueCurrency,
            }
          : undefined,
      }))}
      canManage={manage}
      startFilter={status}
      startNew={manage && params.new === "1"}
    />
  );
}
