import { canEditDelivery, canEditOwnTasks, canManageProjects } from "@/lib/access";
import type { DashboardSession } from "@/lib/auth";
import type { CmsProject, CmsStore } from "@/lib/cms-types";

/** What someone may change on a project. The API checks the same rules again. */
export type ProjectCapability = "manage" | "delivery" | "tasks" | "view";

export function capabilityOf(session: DashboardSession): ProjectCapability {
  if (canManageProjects(session.role)) return "manage";
  if (canEditDelivery(session.role)) return "delivery";
  if (canEditOwnTasks(session.role)) return "tasks";
  return "view";
}

/** Projects this person may open. Still holds private money fields. */
export function visibleProjects(store: CmsStore, session: DashboardSession): CmsProject[] {
  const capability = capabilityOf(session);
  if (capability === "manage") return store.projects;
  const started = store.projects.filter((project) => project.status !== "pipeline");
  if (capability === "delivery") return started;
  return started.filter((project) =>
    project.shares?.some((share) => share.memberId === session.memberId),
  );
}
