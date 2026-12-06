import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { addMonths, startOfMonth, subMonths } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState } from "react";
import { ProjectLayout } from "@/components/common/project-layout";
import CalendarToolbar from "@/components/calendar/calendar-toolbar";
import MonthGrid from "@/components/calendar/month-grid";
import type { CalendarTask } from "@/components/calendar/calendar-task-bar";
import { buildMonthWeeks } from "@/components/calendar/month-grid-model";
import { useWeekStartsOn } from "@/components/calendar/use-week-starts-on";
import TaskDrawer from "@/components/task/task-drawer";
import { getProject } from "@/lib/db/projects";
import {
  getProjectParentSummaries,
  getProjectSubtaskStats,
  getProjectTasks,
} from "@/lib/db/tasks";
import { projectRouteHead } from "@/lib/seo";
import { db } from "@/lib/db/db";
import { parseLocalDate } from "@/lib/due-date-status";
import { taskKey } from "@/lib/task-key";

export const Route = createFileRoute("/_app/project/$projectId/calendar")({
  component: RouteComponent,
  loader: ({ params }) =>
    getProject(db, params.projectId).catch(() => undefined),
  head: projectRouteHead("calendar"),
  validateSearch: (search: Record<string, unknown>): { task?: string } => ({
    task: typeof search.task === "string" ? search.task : undefined,
  }),
});

// Lanes are capped so a busy week cannot push a row taller than the viewport;
// anything past the cap surfaces as a per-day overflow hint.
const MAX_LANES_DESKTOP = 3;
const MAX_LANES_MOBILE = 2;

function useMaxLanes(): number {
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window === "undefined" ||
      window.matchMedia("(min-width: 640px)").matches,
  );

  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const onChange = (event: MediaQueryListEvent) =>
      setIsDesktop(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return isDesktop ? MAX_LANES_DESKTOP : MAX_LANES_MOBILE;
}

function RouteComponent() {
  const { projectId } = Route.useParams();
  const { task: selectedTaskId } = Route.useSearch();
  const navigate = useNavigate();
  const tasks = useLiveQuery(() => getProjectTasks(db, projectId), [projectId]);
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
  const maxLanes = useMaxLanes();
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(new Date()),
  );
  const [weekStartsOn] = useWeekStartsOn();

  const scheduledTasks: CalendarTask[] = useMemo(
    () =>
      (tasks ?? []).flatMap((task) => {
        const start = task.startDate
          ? parseLocalDate(task.startDate)
          : undefined;
        const end = task.dueDate ? parseLocalDate(task.dueDate) : undefined;
        const scheduleStart = start ?? end;
        const scheduleEnd = end ?? start;
        if (!scheduleStart || !scheduleEnd) return [];
        const earlier =
          scheduleStart <= scheduleEnd ? scheduleStart : scheduleEnd;
        const later =
          scheduleStart <= scheduleEnd ? scheduleEnd : scheduleStart;
        const parentSummary = task.parentId
          ? parentSummaries?.get(task.parentId)
          : undefined;
        const parentKey = parentSummary
          ? taskKey(slug, parentSummary.number)
          : undefined;
        return [
          {
            id: task.id,
            title: task.title,
            status: task.status,
            key: taskKey(slug, task.number),
            parentKey: parentKey || undefined,
            subtaskProgress: subtaskStatsByParent?.get(task.id),
            scheduleStart: earlier,
            scheduleEnd: later,
          },
        ];
      }),
    [tasks, slug, parentSummaries, subtaskStatsByParent],
  );

  const weeks = useMemo(
    () => buildMonthWeeks(visibleMonth, weekStartsOn),
    [visibleMonth, weekStartsOn],
  );

  function openTask(taskId: string) {
    void navigate({
      to: "/project/$projectId/calendar",
      params: { projectId },
      search: { task: taskId },
    });
  }

  function closeTask() {
    void navigate({
      to: "/project/$projectId/calendar",
      params: { projectId },
      search: {},
    });
  }

  if (tasks === undefined) {
    return (
      <ProjectLayout projectId={projectId} activeView="calendar">
        <div className="flex h-full flex-col" aria-hidden="true">
          <div className="border-b border-border/80 px-3 py-3 sm:px-4">
            <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          </div>
          <div className="grid flex-1 grid-cols-7 gap-px bg-border/50 p-px">
            {Array.from({ length: 35 }, (_, i) => `skeleton-cell-${i}`).map(
              (key) => (
                <div key={key} className="min-h-24 animate-pulse bg-muted/40" />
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
    <ProjectLayout projectId={projectId} activeView="calendar">
      <div className="flex h-full min-h-0 flex-col">
        <CalendarToolbar
          visibleMonth={visibleMonth}
          onPreviousMonth={() =>
            setVisibleMonth((current) => subMonths(current, 1))
          }
          onNextMonth={() =>
            setVisibleMonth((current) => addMonths(current, 1))
          }
          onToday={() => setVisibleMonth(startOfMonth(new Date()))}
        />
        <MonthGrid
          weeks={weeks}
          tasks={scheduledTasks}
          visibleMonth={visibleMonth}
          maxLanes={maxLanes}
          onOpenTask={openTask}
        />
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
