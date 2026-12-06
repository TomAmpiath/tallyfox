import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useMemo, useState } from "react";
import { ProjectLayout } from "@/components/common/project-layout";
import TimelineGantt, {
  type TimelineGanttTask,
} from "@/components/timeline/timeline-gantt";
import {
  buildTimeline,
  createInitialTimelineRangeBounds,
  extendTimelineRangeBounds,
} from "@/components/timeline/timeline-model";
import TaskDrawer from "@/components/task/task-drawer";
import { getProject } from "@/lib/db/projects";
import {
  getProjectColumns,
  getProjectParentSummaries,
  getProjectSubtaskStats,
  getProjectTasks,
} from "@/lib/db/tasks";
import { projectRouteHead } from "@/lib/seo";
import { db } from "@/lib/db/db";
import { taskKey } from "@/lib/task-key";

export const Route = createFileRoute("/_app/project/$projectId/timeline")({
  component: RouteComponent,
  loader: ({ params }) =>
    getProject(db, params.projectId).catch(() => undefined),
  head: projectRouteHead("timeline"),
  validateSearch: (search: Record<string, unknown>): { task?: string } => ({
    task: typeof search.task === "string" ? search.task : undefined,
  }),
});

function RouteComponent() {
  const { projectId } = Route.useParams();
  const { task: selectedTaskId } = Route.useSearch();
  const navigate = useNavigate();
  const tasks = useLiveQuery(() => getProjectTasks(db, projectId), [projectId]);
  const columns = useLiveQuery(
    () => getProjectColumns(db, projectId),
    [projectId],
  );
  const project = useLiveQuery(() => getProject(db, projectId), [projectId]);
  const subtaskStatsByParent = useLiveQuery(
    () => getProjectSubtaskStats(db, projectId),
    [projectId],
  );
  const parentSummaries = useLiveQuery(
    () => getProjectParentSummaries(db, projectId),
    [projectId],
  );
  const slug = project?.slug ?? "";

  const timelineTasks: TimelineGanttTask[] = useMemo(() => {
    const columnsBySlug = new Map(
      (columns ?? []).map((column) => [String(column.slug), column]),
    );
    return (tasks ?? []).map((task) => {
      const column = columnsBySlug.get(String(task.status));
      const parentSummary = task.parentId
        ? parentSummaries?.get(task.parentId)
        : undefined;
      const parentKey = parentSummary
        ? taskKey(slug, parentSummary.number)
        : undefined;
      return {
        id: task.id,
        title: task.title,
        status: task.status,
        statusName: column?.name ?? String(task.status),
        isFinal: column?.isFinal ?? false,
        priority: task.priority,
        key: taskKey(slug, task.number),
        parentKey: parentKey || undefined,
        subtaskProgress: subtaskStatsByParent?.get(task.id),
        startDate: task.startDate,
        dueDate: task.dueDate,
        position: task.position,
      };
    });
  }, [tasks, columns, slug, parentSummaries, subtaskStatsByParent]);

  const [rangeState, setRangeState] = useState(() => ({
    projectId,
    bounds: createInitialTimelineRangeBounds(),
  }));

  const rangeBounds = useMemo(
    () =>
      rangeState.projectId === projectId
        ? rangeState.bounds
        : createInitialTimelineRangeBounds(),
    [rangeState, projectId],
  );

  const model = useMemo(
    () => buildTimeline(timelineTasks, undefined, rangeBounds),
    [timelineTasks, rangeBounds],
  );

  const firstDay = model.days[0]?.date;
  const lastDay = model.days.at(-1)?.date;

  const extendRange = useCallback(
    (direction: "left" | "right") => {
      if (!firstDay || !lastDay) return;
      setRangeState((prev) => {
        const currentBounds =
          prev.projectId === projectId
            ? prev.bounds
            : createInitialTimelineRangeBounds();
        const nextBounds = extendTimelineRangeBounds(
          currentBounds,
          firstDay,
          lastDay,
          direction,
        );
        if (prev.projectId === projectId && nextBounds === prev.bounds) {
          return prev;
        }
        return { projectId, bounds: nextBounds };
      });
    },
    [firstDay, lastDay, projectId],
  );

  function openTask(taskId: string) {
    void navigate({
      to: "/project/$projectId/timeline",
      params: { projectId },
      search: { task: taskId },
    });
  }

  function closeTask() {
    void navigate({
      to: "/project/$projectId/timeline",
      params: { projectId },
      search: {},
    });
  }

  function goToBoard() {
    void navigate({
      to: "/project/$projectId/board",
      params: { projectId },
    });
  }

  if (tasks === undefined || columns === undefined) {
    return (
      <ProjectLayout projectId={projectId} activeView="timeline">
        <div className="flex h-full min-h-0 flex-col" aria-hidden="true">
          <div className="border-b border-border/80 px-3 py-2 sm:px-4">
            <div className="h-6 w-40 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
            {Array.from({ length: 6 }, (_, i) => `skeleton-row-${i}`).map(
              (key) => (
                <div
                  key={key}
                  className="h-11 w-full shrink-0 animate-pulse rounded bg-muted/50"
                />
              ),
            )}
          </div>
        </div>
        <TaskDrawer
          projectId={projectId}
          taskId={selectedTaskId}
          onClose={closeTask}
          onSelectTask={openTask}
        />
      </ProjectLayout>
    );
  }

  return (
    <ProjectLayout projectId={projectId} activeView="timeline">
      <TimelineGantt
        key={projectId}
        model={model}
        projectId={projectId}
        onOpenTask={openTask}
        onEmptyAction={goToBoard}
        onExtendRange={extendRange}
      />
      <TaskDrawer
        projectId={projectId}
        taskId={selectedTaskId}
        onClose={closeTask}
        onSelectTask={openTask}
      />
    </ProjectLayout>
  );
}
