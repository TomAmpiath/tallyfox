import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Archive,
  Calendar,
  CalendarClock,
  CalendarX,
  CornerLeftUp,
  ListTree,
  Plus,
  SquareCheckBig,
} from "lucide-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import type { Column, Label, Task } from "@/lib/db/schema";
import type { ParentTaskSummary, SubtaskProgress } from "@/lib/db/tasks";
import { Badge } from "@/components/ui/badge";
import { getColumnIcon } from "@/lib/column";
import { getDueDateStatus, parseLocalDate } from "@/lib/due-date-status";
import { formatShortDate } from "@/lib/format";
import { getPriorityIcon } from "@/lib/priority";
import { getChecklistStats } from "@/lib/task-checklist";
import { taskKey } from "@/lib/task-key";
import { cn } from "@/lib/utils";
import { TaskLabels } from "@/components/task/task-labels";

const dueDateTextColors = {
  overdue: "text-destructive-foreground",
  "due-soon": "text-warning-foreground",
  "far-future": "text-muted-foreground",
  "no-due-date": "text-muted-foreground",
} as const;

/**
 * A single task card in the Kanban board. This component displays the task's
 * title, labels, and priority/due date information.
 *
 * The card is designed to be a compact representation of a task, with a
 * maximum of three lines of text. The priority and due date information is
 * displayed in a separate row below the title and labels.
 *
 */
// Memoized: during a drag the board re-renders on every drop-slot change,
// and this card is the expensive leaf (badge, icons, dates). Props are
// shallow-stable there — task/labels refs ride the live query; only the
// card changing columns or dragging state re-renders.
export const TaskCardView = memo(function TaskCardView({
  task,
  labels,
  isFinal = false,
  dimmed,
  taskKey,
  parentKey,
  subtaskProgress,
}: {
  task: Task;
  labels?: Label[];
  isFinal?: boolean;
  dimmed?: boolean;
  taskKey: string;
  parentKey?: string;
  subtaskProgress?: SubtaskProgress;
}) {
  const dueDateStatus = getDueDateStatus(task.dueDate, isFinal);
  const isOverdue = dueDateStatus === "overdue";
  const { t } = useTranslation("board");
  const { t: tCommon } = useTranslation("common");
  const priorityLabels: Record<Task["priority"], string> = {
    urgent: tCommon("priority.urgent"),
    high: tCommon("priority.high"),
    medium: tCommon("priority.medium"),
    low: tCommon("priority.low"),
    "no-priority": tCommon("priority.noPriority"),
  };
  const priorityText = priorityLabels[task.priority];
  const checklist = getChecklistStats(task.description);
  const hasSubtasks =
    subtaskProgress !== undefined && subtaskProgress.total > 0;
  const showFooter = !isFinal || Boolean(checklist) || hasSubtasks;

  return (
    <article
      className={cn(
        "group relative rounded-lg border p-3 transition-[background-color,border-color,box-shadow] duration-150 ease-out select-none",
        // Finished work steps back so open cards draw the eye.
        isFinal ? "bg-background/60" : "bg-card shadow-sm/5",
        dimmed && "border-ring/40 bg-card shadow-lg",
        !dimmed &&
          (isOverdue
            ? "border-destructive/70 ring-[3px] ring-destructive/10"
            : "border-border/80 hover:bg-background hover:shadow-sm"),
      )}
    >
      <div className="mb-2 flex items-center gap-1.5 font-medium text-[11px] text-muted-foreground/90">
        <span className="truncate">{taskKey}</span>
        {parentKey && (
          <span
            title={t("card.subtaskOf", { key: parentKey })}
            aria-label={t("card.subtaskOf", { key: parentKey })}
            className="inline-flex min-w-0 items-center gap-0.5 rounded bg-muted/70 px-1 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
          >
            <CornerLeftUp className="size-2.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{parentKey}</span>
          </span>
        )}
      </div>
      <div className={cn(showFooter && "mb-2.5")}>
        <div
          className={cn(
            "overflow-hidden wrap-break-word font-medium text-[15px] leading-5",
            isFinal ? "text-muted-foreground" : "text-foreground/95",
          )}
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            wordBreak: "break-word",
            hyphens: "auto",
          }}
        >
          {task.title}
        </div>
      </div>

      {!isFinal && labels && labels.length > 0 && (
        <div className="mb-2.5">
          <TaskLabels labels={labels} />
        </div>
      )}

      {showFooter && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {!isFinal && (
            <Badge
              variant={task.priority === "urgent" ? "destructive" : "outline"}
              title={priorityText}
              className="gap-1 font-medium rounded-md! text-sm h-6!"
            >
              {getPriorityIcon(task.priority)}
              <span>{priorityText}</span>
            </Badge>
          )}
          {!isFinal && task.dueDate && (
            <div
              className={cn(
                "flex h-5 items-center gap-1 text-[10px]",
                isOverdue && "font-medium",
                dueDateTextColors[dueDateStatus],
              )}
            >
              {dueDateStatus === "overdue" && (
                <CalendarX className="h-3 w-3" aria-hidden="true" />
              )}
              {dueDateStatus === "due-soon" && (
                <CalendarClock className="h-3 w-3" aria-hidden="true" />
              )}
              {(dueDateStatus === "far-future" ||
                dueDateStatus === "no-due-date") && (
                <Calendar className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{formatShortDate(parseLocalDate(task.dueDate))}</span>
            </div>
          )}
          {hasSubtasks && (
            <span
              title={t("card.subtaskProgress", {
                done: subtaskProgress.done,
                count: subtaskProgress.total,
              })}
              aria-label={t("card.subtaskProgress", {
                done: subtaskProgress.done,
                count: subtaskProgress.total,
              })}
              className={cn(
                "inline-flex h-5 shrink-0 cursor-default items-center gap-1 rounded-md px-1.5 text-[10px] font-medium tabular-nums",
                subtaskProgress.done === subtaskProgress.total
                  ? "bg-success/10 text-success-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              <ListTree className="size-3 shrink-0" aria-hidden="true" />
              {subtaskProgress.done}/{subtaskProgress.total}
            </span>
          )}
          {checklist && (
            <span className="inline-flex h-5 shrink-0 cursor-default items-center gap-1 rounded-md px-1 text-[10px] tabular-nums">
              <SquareCheckBig className="size-3" aria-hidden="true" />
              {checklist.done}/{checklist.total}
            </span>
          )}
        </div>
      )}
    </article>
  );
});

function SortableTaskCard({
  task,
  labels,
  isFinal,
  disabled,
  justDraggedRef,
  onOpen,
  taskKey,
  parentKey,
  subtaskProgress,
}: {
  task: Task;
  labels?: Label[];
  isFinal: boolean;
  disabled: boolean;
  justDraggedRef: React.RefObject<boolean>;
  onOpen: (taskId: string) => void;
  taskKey: string;
  parentKey?: string;
  subtaskProgress?: SubtaskProgress;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, disabled });

  return (
    <div
      ref={setNodeRef}
      data-task-id={task.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (!justDraggedRef.current) onOpen(task.id);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !isDragging) onOpen(task.id);
      }}
      tabIndex={0}
      className="cursor-pointer touch-none outline-none"
    >
      <TaskCardView
        task={task}
        labels={labels}
        isFinal={isFinal}
        dimmed={isDragging}
        taskKey={taskKey}
        parentKey={parentKey}
        subtaskProgress={subtaskProgress}
      />
    </div>
  );
}

// Element-wise compare for the lane's tasks: the preview/live pipeline hands
// each render a fresh `tasks` array, so default shallow compare would never
// hold — but during a drag only the source/target lanes change their
// element order, and every other lane's array is element-identical.
function sameTaskList(a: Task[], b: Task[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function boardColumnPropsEqual(
  prev: BoardColumnProps,
  next: BoardColumnProps,
): boolean {
  return (
    prev.column === next.column &&
    sameTaskList(prev.tasks, next.tasks) &&
    prev.labelsByTask === next.labelsByTask &&
    prev.subtaskStatsByParent === next.subtaskStatsByParent &&
    prev.parentSummaries === next.parentSummaries &&
    prev.filterActive === next.filterActive &&
    prev.disabled === next.disabled &&
    prev.justDraggedRef === next.justDraggedRef &&
    prev.onOpenTask === next.onOpenTask &&
    prev.onCreateTask === next.onCreateTask &&
    prev.onArchiveColumn === next.onArchiveColumn &&
    prev.registerLaneRef === next.registerLaneRef &&
    prev.projectSlug === next.projectSlug
  );
}

interface BoardColumnProps {
  column: Column;
  tasks: Task[];
  labelsByTask: Map<string, Label[]>;
  subtaskStatsByParent: Map<string, SubtaskProgress>;
  parentSummaries: Map<string, ParentTaskSummary>;
  filterActive: boolean;
  disabled: boolean;
  justDraggedRef: React.RefObject<boolean>;
  onOpenTask: (taskId: string) => void;
  onCreateTask: (columnId: string) => void;
  onArchiveColumn: (column: Column) => void;
  registerLaneRef: (columnId: string, element: HTMLElement | null) => void;
  projectSlug: string;
}

// Memoized with an element-wise tasks comparison: unaffected lanes skip
// re-rendering entirely on each drag preview tick.
const BoardColumn = memo(function BoardColumn({
  column,
  tasks,
  labelsByTask,
  subtaskStatsByParent,
  parentSummaries,
  filterActive,
  disabled,
  justDraggedRef,
  onOpenTask,
  onCreateTask,
  onArchiveColumn,
  registerLaneRef,
  projectSlug,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: "column", taskIds: tasks.map((task) => task.id) },
    disabled,
  });
  const { t } = useTranslation("board");
  const showArchiveAction = column.isFinal && tasks.length > 0;
  const archiveLabel = t("column.archiveLabel", {
    count: tasks.length,
    columnName: column.name,
  });

  return (
    <section
      ref={(element) => {
        setNodeRef(element);
        registerLaneRef(column.id, element);
      }}
      className={`flex h-full min-h-0 w-full flex-col gap-2 rounded-xl bg-muted/50 p-2 ${isOver ? "ring-2 ring-ring/40" : ""}`}
    >
      <header className="flex items-center justify-between gap-2 px-1.5 py-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-muted-foreground">
            {getColumnIcon(column.slug, column.isFinal)}
          </span>
          <h2 className="truncate text-sm font-medium text-foreground/95">
            {column.name}
          </h2>
          <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
            {tasks.length}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {showArchiveAction && (
            <button
              type="button"
              onClick={() => onArchiveColumn(column)}
              title={archiveLabel}
              aria-label={archiveLabel}
              className="flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onCreateTask(column.id)}
            title={t("column.addTaskToColumn", { columnName: column.name })}
            aria-label={t("column.addTaskToColumn", {
              columnName: column.name,
            })}
            className="flex shrink-0 items-center rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-accent/50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="flex flex-col gap-2 overflow-auto">
        <SortableContext
          items={tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => {
            const parentSummary = task.parentId
              ? parentSummaries.get(task.parentId)
              : undefined;
            const parentKey = parentSummary
              ? taskKey(projectSlug, parentSummary.number)
              : undefined;
            return (
              <SortableTaskCard
                key={task.id}
                task={task}
                labels={labelsByTask.get(task.id)}
                isFinal={column.isFinal}
                disabled={disabled}
                justDraggedRef={justDraggedRef}
                onOpen={onOpenTask}
                taskKey={taskKey(projectSlug, task.number)}
                parentKey={parentKey || undefined}
                subtaskProgress={subtaskStatsByParent.get(task.id)}
              />
            );
          })}
        </SortableContext>
        {tasks.length === 0 && (
          <p className="px-1.5 py-1 text-xs text-muted-foreground">
            {filterActive ? t("column.noMatchingTasks") : t("column.noTasks")}
          </p>
        )}
      </div>
    </section>
  );
}, boardColumnPropsEqual);

export default BoardColumn;
