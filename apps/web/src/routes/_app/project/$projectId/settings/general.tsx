import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { NotFound } from "@/components/common/not-found";
import { ProjectLayout } from "@/components/common/project-layout";
import {
  ProjectGeneralSettings,
  ProjectGeneralSettingsSkeleton,
} from "@/components/project/settings/project-general-settings";
import { db } from "@/lib/db/db";
import { getProject } from "@/lib/db/projects";
import { projectRouteHead } from "@/lib/seo";

export const Route = createFileRoute(
  "/_app/project/$projectId/settings/general",
)({
  component: RouteComponent,
  loader: ({ params }) =>
    getProject(db, params.projectId).catch(() => undefined),
  head: projectRouteHead("settings"),
});

function RouteComponent() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const project = useLiveQuery(
    async () => (await getProject(db, projectId)) ?? null,
    [projectId],
  );

  if (project === undefined) {
    return (
      <ProjectLayout projectId={projectId} activeView="settings">
        <ProjectGeneralSettingsSkeleton />
      </ProjectLayout>
    );
  }

  if (project === null) {
    return <NotFound />;
  }

  return (
    <ProjectLayout projectId={projectId} activeView="settings">
      <ProjectGeneralSettings
        project={project}
        onDeleted={() => void navigate({ to: "/" })}
      />
    </ProjectLayout>
  );
}
