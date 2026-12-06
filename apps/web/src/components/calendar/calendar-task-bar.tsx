import { CornerLeftUp, ListTree } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import type { SubtaskProgress } from "@/lib/db/tasks";
import { cn } from "@/lib/utils";
import { formatDayRange } from "@/lib/due-date-status";
import type { PackableTask, WeekSegment } from "./month-grid-model";

export type CalendarTask = PackableTask & {
  title: string;
  status: string;
  /** Ticket key (`SLUG-12`); empty until the route resolves the project. */
  key: string;
  parentKey?: string;
  subtaskProgress?: SubtaskProgress;
};

const STATUS_CLASSES: Record<string, string> = {
  backlog:
    "border-zinc-500/35 bg-zinc-500/15 hover:border-zinc-500/50 hover:bg-zinc-500/20",
  "to-do":
    "border-slate-500/35 bg-slate-500/15 hover:border-slate-500/50 hover:bg-slate-500/20",
  "in-progress":
    "border-blue-500/35 bg-blue-500/15 hover:border-blue-500/50 hover:bg-blue-500/20",
  "in-review":
    "border-amber-500/40 bg-amber-500/15 hover:border-amber-500/55 hover:bg-amber-500/20",
  done: "border-emerald-500/35 bg-emerald-500/15 hover:border-emerald-500/50 hover:bg-emerald-500/20",
};

export function getCalendarTaskStatusClass(status: string): string {
  return (
    STATUS_CLASSES[status] ??
    "border-primary/25 bg-primary/12 hover:border-primary/40 hover:bg-primary/18"
  );
}

type CalendarTaskBarProps = {
  segment: WeekSegment<CalendarTask>;
  onOpenTask: (taskId: string) => void;
};

export default function CalendarTaskBar({
  segment,
  onOpenTask,
}: CalendarTaskBarProps): JSX.Element {
  const { t } = useTranslation("calendar");
  const {
    task,
    lane,
    columnStart,
    columnEnd,
    continuesBefore,
    continuesAfter,
  } = segment;

  const range = formatDayRange(task.scheduleStart, task.scheduleEnd);
  const prefix = task.key ? `${task.key} · ${task.title}` : task.title;
  const hasSubtasks =
    task.subtaskProgress !== undefined && task.subtaskProgress.total > 0;
  const hierarchyNote = task.parentKey
    ? t("taskBarParentContext", { parentKey: task.parentKey })
    : hasSubtasks
      ? t("taskBarSubtaskProgress", {
          done: task.subtaskProgress!.done,
          count: task.subtaskProgress!.total,
        })
      : null;
  const label = hierarchyNote ? `${prefix} (${hierarchyNote})` : prefix;

  return (
    <button
      type="button"
      style={{
        gridColumn: `${columnStart} / ${columnEnd}`,
        // Row 1 holds the date numbers, so lanes start at row 2.
        gridRow: lane + 2,
      }}
      title={t("taskBarTitle", { label, range })}
      aria-label={t("taskBarLabel", { label, range })}
      data-task-status={task.status}
      onClick={() => onOpenTask(task.id)}
      className={cn(
        "z-10 mb-0.5 flex h-6.5! min-w-0 items-center gap-1 overflow-hidden border px-1.5 text-left text-[11px] font-medium leading-none text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-5",
        getCalendarTaskStatusClass(task.status),
        // Bars that run past a week edge lose their cap there so the two halves
        // read as one continuous span across rows.
        continuesBefore ? "rounded-l-none border-l-0" : "ml-1 rounded-l-md",
        continuesAfter ? "rounded-r-none border-r-0" : "mr-1 rounded-r-md",
      )}
    >
      {task.parentKey && (
        <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] text-muted-foreground">
          <CornerLeftUp className="size-2.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">{task.parentKey}</span>
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{task.title}</span>
      {hasSubtasks && (
        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] tabular-nums text-muted-foreground">
          <ListTree className="size-2.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">
            {task.subtaskProgress!.done}/{task.subtaskProgress!.total}
          </span>
        </span>
      )}
    </button>
  );
}
