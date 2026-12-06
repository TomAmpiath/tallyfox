import { useLiveQuery } from "dexie-react-hooks";
import { Archive, ArrowLeftRight, MoreHorizontal, Unlink } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getColumnIcon } from "@/lib/column";
import { isTaskArchived } from "@/lib/db/archive";
import { db } from "@/lib/db/db";
import type { Column, Task } from "@/lib/db/schema";
import { getTask, setTaskParent } from "@/lib/db/tasks";
import { i18n } from "@/lib/i18n";
import { taskKey } from "@/lib/task-key";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import TaskParentPicker from "./task-parent-picker";

/**
 * Compact clickable parent-task pill rendered above a subtask's title in the
 * task drawer. Shows the parent's column icon, key, truncated title, and an
 * Archived badge when archived, plus actions to change or detach the parent.
 */
export default function TaskParentPill({
  task,
  parentId,
  projectSlug,
  columns,
  disabled = false,
  onSelectTask,
}: {
  task: Task;
  parentId: string;
  projectSlug: string;
  columns: Column[];
  disabled?: boolean;
  onSelectTask: (taskId: string) => void;
}) {
  const { t } = useTranslation("task");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);

  const parent = useLiveQuery(() => getTask(db, parentId), [parentId]);
  if (!parent) return null;

  const parentColumn = columns.find((column) => column.id === parent.columnId);
  const parentIsFinal = parentColumn?.isFinal ?? false;
  const parentArchived = isTaskArchived(parent);
  const parentKeyText = taskKey(projectSlug, parent.number);

  async function handleChangeParent(nextParentId: string): Promise<boolean> {
    try {
      await setTaskParent(db, task.id, nextParentId);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : i18n.t("task:parentPill.errors.change"),
      );
      return false;
    }
  }

  async function handleRemoveParent() {
    if (removing || disabled) return;
    setRemoving(true);
    try {
      await setTaskParent(db, task.id, null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : i18n.t("task:parentPill.errors.remove"),
      );
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div
      ref={pillRef}
      className="inline-flex max-w-full items-center gap-0.5 self-start rounded-md border border-border bg-muted/40 p-0.5"
    >
      <button
        type="button"
        onClick={() => onSelectTask(parent.id)}
        aria-label={t("parentPill.openParent", { key: parentKeyText })}
        title={parent.title}
        className={cn(
          "flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm px-2 py-0.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <span className="shrink-0">
          {getColumnIcon(parent.status, parentIsFinal)}
        </span>
        <span className="shrink-0 font-mono text-[11px] font-medium text-muted-foreground">
          {parentKeyText}
        </span>
        <span className="min-w-0 truncate text-xs font-medium text-foreground/90">
          {parent.title}
        </span>
        {parentArchived && (
          <Badge
            variant="secondary"
            className="h-4 shrink-0 gap-1 px-1.5 text-[10px]"
          >
            <Archive className="size-2.5" aria-hidden="true" />
            {t("drawer.archived")}
          </Badge>
        )}
      </button>

      {!disabled && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={t("parentPill.actions")}
                  disabled={removing}
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                >
                  <MoreHorizontal className="size-3.5" aria-hidden="true" />
                </button>
              }
            />
            <DropdownMenuContent align="start" className="w-44">
              <DropdownMenuItem onClick={() => setPickerOpen(true)}>
                <ArrowLeftRight aria-hidden="true" />
                {t("parentPill.changeParent")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={removing}
                onClick={() => void handleRemoveParent()}
              >
                <Unlink aria-hidden="true" />
                {t("parentPill.removeParent")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <TaskParentPicker
            mode="parent"
            projectId={task.projectId}
            projectSlug={projectSlug}
            taskId={task.id}
            columns={columns}
            selectedParentId={parentId}
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            anchor={pillRef}
            onSelect={handleChangeParent}
          />
        </>
      )}
    </div>
  );
}
