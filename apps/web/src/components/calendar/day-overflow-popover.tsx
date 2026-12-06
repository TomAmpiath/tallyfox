import { CornerLeftUp, ListTree } from "lucide-react";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatDayRange } from "@/lib/due-date-status";
import { formatLongDate } from "@/lib/format";
import type { CalendarTask } from "./calendar-task-bar";

type DayOverflowPopoverProps = {
  day: Date;
  /** Every task on this day, not just the ones the lane cap hid. */
  tasks: CalendarTask[];
  hiddenCount: number;
  onOpenTask: (taskId: string) => void;
};

export default function DayOverflowPopover({
  day,
  tasks,
  hiddenCount,
  onOpenTask,
}: DayOverflowPopoverProps): JSX.Element {
  const { t } = useTranslation("calendar");
  const [open, setOpen] = useState(false);

  const dayLabel = formatLongDate(day);

  const handleSelectTask = (taskId: string) => {
    setOpen(false);
    onOpenTask(taskId);
  };

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        aria-label={t("tasksOnDay", { date: dayLabel })}
        className="w-full truncate rounded-sm px-1.5 pb-1 text-left text-[10px] leading-tight text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t("overflowMore", { count: hiddenCount })}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <div className="space-y-1">
          <p className="px-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {dayLabel}
          </p>
          <div className="max-h-64 space-y-0.5 overflow-y-auto">
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => handleSelectTask(task.id)}
                className="flex w-full min-w-0 flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="w-full truncate text-xs font-medium text-foreground">
                  {task.title}
                </span>
                {(task.key ||
                  task.parentKey ||
                  (task.subtaskProgress && task.subtaskProgress.total > 0)) && (
                  <span className="flex w-full min-w-0 items-center gap-1.5 text-[10px] text-muted-foreground">
                    {task.key && <span className="truncate">{task.key}</span>}
                    {task.parentKey && (
                      <span
                        title={t("taskBarParentContext", {
                          parentKey: task.parentKey,
                        })}
                        className="inline-flex shrink-0 items-center gap-0.5 font-mono"
                      >
                        <CornerLeftUp
                          className="size-2.5 shrink-0"
                          aria-hidden="true"
                        />
                        {task.parentKey}
                      </span>
                    )}
                    {task.subtaskProgress && task.subtaskProgress.total > 0 && (
                      <span
                        title={t("taskBarSubtaskProgress", {
                          done: task.subtaskProgress.done,
                          count: task.subtaskProgress.total,
                        })}
                        className="inline-flex shrink-0 items-center gap-0.5 tabular-nums"
                      >
                        <ListTree
                          className="size-2.5 shrink-0"
                          aria-hidden="true"
                        />
                        {task.subtaskProgress.done}/{task.subtaskProgress.total}
                      </span>
                    )}
                  </span>
                )}
                <span className="w-full truncate text-[11px] text-muted-foreground">
                  {formatDayRange(task.scheduleStart, task.scheduleEnd)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
