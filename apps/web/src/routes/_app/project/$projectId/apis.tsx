import { createFileRoute } from "@tanstack/react-router";
import { ApiClient } from "@/components/api-client/api-client";
import { ProjectLayout } from "@/components/common/project-layout";
import { db } from "@/lib/db/db";
import { getProject } from "@/lib/db/projects";
import { projectRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/project/$projectId/apis")({
  component: ApiRoute,
  loader: ({ params }) =>
    getProject(db, params.projectId).catch(() => undefined),
  head: projectRouteHead("apis"),
});
function ApiRoute() {
  const { projectId } = Route.useParams();
  return (
    <ProjectLayout projectId={projectId} activeView="apis">
      <ApiClient key={projectId} projectId={projectId} />
    </ProjectLayout>
  );
}
