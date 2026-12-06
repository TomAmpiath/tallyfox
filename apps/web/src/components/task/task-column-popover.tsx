import { useLiveQuery } from "dexie-react-hooks";
import { useTranslation } from "react-i18next";
import { db } from "@/lib/db/db";
import { getProject } from "@/lib/db/projects";
import {
  getSubtaskProgress,
  moveTaskToColumn,
  ParentCompletionBlockedError,
} from "@/lib/db/tasks";
import type { Column, Task } from "@/lib/db/schema";
import { i18n } from "@/lib/i18n";
import { toast } from "@/lib/toast";
import TaskOptionPopover from "./task-option-popover";

export default function TaskColumnPopover({
  task,
  columns,
  disabled = false,
  children,
}: {
  task: Task;
  columns: Column[];
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const { t } = useTranslation("task");
  const project = useLiveQuery(
    () => (!task.parentId ? getProject(db, task.projectId) : null),
    [task.projectId, task.parentId],
  );
  const progress = useLiveQuery(
    () => (!task.parentId ? getSubtaskProgress(db, task.id) : null),
    [task.id, task.parentId],
  );

  const isCurrentlyFinal =
    columns.find((candidate) => candidate.id === task.columnId)?.isFinal ??
    false;
  const remainingSubtasks = progress?.remaining ?? 0;
  const blockedFinal =
    Boolean(project?.blockParentCompletion) &&
    !isCurrentlyFinal &&
    remainingSubtasks > 0;
  const blockedTooltip = blockedFinal
    ? t("column.blockedParentTooltip", { count: remainingSubtasks })
    : undefined;

  async function handleColumnChange(columnId: string): Promise<boolean> {
    if (columnId === task.columnId) {
      return true;
    }
    const column = columns.find((candidate) => candidate.id === columnId);
    if (!column) return false;
    try {
      await moveTaskToColumn(db, task.id, column.slug);
      return true;
    } catch (error) {
      if (error instanceof ParentCompletionBlockedError) {
        const message = i18n.t("task:column.blockedParentTooltip", {
          count: error.remainingSubtasks,
        });
        toast.error(message);
        return false;
      }
      const fallback = i18n.t("task:column.error");
      toast.error(error instanceof Error ? error.message : fallback);
      return false;
    }
  }

  if (disabled) return <>{children}</>;

  return (
    <TaskOptionPopover
      options={columns.map((column) => {
        const optionDisabled = blockedFinal && column.isFinal;
        return {
          key: column.id,
          label: <span className="text-sm">{column.name}</span>,
          disabled: optionDisabled,
          disabledTooltip: optionDisabled ? blockedTooltip : undefined,
        };
      })}
      selectedKey={task.columnId}
      onSelect={handleColumnChange}
    >
      {children}
    </TaskOptionPopover>
  );
}
