import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  Calendar,
  CalendarClock,
  CalendarX,
  ChevronRight,
  Link2,
  ListTree,
  MoreHorizontal,
  Trash2,
  Unlink,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { getColumnIcon } from "@/lib/column";
import { isTaskArchived } from "@/lib/db/archive";
import { db } from "@/lib/db/db";
import type { Column, Task, TaskPriority } from "@/lib/db/schema";
import {
  createTask,
  getSubtaskProgress,
  getTaskSubtasks,
  QUICK_ADD_TITLE_MAX,
  QUICK_ADD_TITLE_MIN,
  setTaskParent,
} from "@/lib/db/tasks";
import {
  formatDateShort,
  getDueDateStatus,
  parseLocalDate,
} from "@/lib/due-date-status";
import { formatMediumDate } from "@/lib/format";
import { i18n } from "@/lib/i18n";
import { getPriorityIcon } from "@/lib/priority";
import { taskKey } from "@/lib/task-key";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { SectionAddButton } from "./sections/section-add-button";
import { SectionHeader } from "./sections/section-header";
import { sectionRowClass } from "./sections/section-row-class";
import { resolveSubtaskDefaultColumn } from "./subtask-helpers";
import TaskColumnPopover from "./task-column-popover";
import TaskDeleteDialog from "./task-delete-dialog";
import TaskParentPicker from "./task-parent-picker";

const DUE_DATE_CLASS = {
  overdue: "text-destructive-foreground font-medium",
  "due-soon": "text-warning-foreground",
  "far-future": "text-muted-foreground",
  "no-due-date": "text-muted-foreground",
} as const;

/**
 * Collapsible Subtasks section rendered in the task drawer for top-level
 * tasks. Supports rollup progress, inline quick-add, linking existing
 * standalone tasks, inline column updates, navigation, detaching, and deletion.
 */
export default function TaskSubtasks({
  task,
  projectSlug,
  columns,
  disabled = false,
  onSelectTask,
}: {
  task: Task;
  projectSlug: string;
  columns: Column[];
  disabled?: boolean;
  onSelectTask: (taskId: string) => void;
}) {
  const { t } = useTranslation("task");
  const priorityNames: Record<TaskPriority, string> = {
    "no-priority": t("priority.noPriority"),
    low: t("priority.low"),
    medium: t("priority.medium"),
    high: t("priority.high"),
    urgent: t("priority.urgent"),
  };

  const [isOpen, setIsOpen] = useState(true);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddTitle, setQuickAddTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [detachingId, setDetachingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const quickAddInputRef = useRef<HTMLInputElement>(null);

  const subtasks = useLiveQuery(() => getTaskSubtasks(db, task.id), [task.id]);
  const progress = useLiveQuery(
    () => getSubtaskProgress(db, task.id),
    [task.id],
  );

  const finalColumnIds = useMemo(
    () =>
      new Set(
        columns.filter((column) => column.isFinal).map((column) => column.id),
      ),
    [columns],
  );

  useEffect(() => {
    if (disabled) {
      setQuickAddOpen(false);
      setQuickAddTitle("");
    }
  }, [disabled]);

  useEffect(() => {
    if (quickAddOpen) {
      quickAddInputRef.current?.focus();
    }
  }, [quickAddOpen]);

  function handleToggleQuickAdd() {
    if (disabled) return;
    setQuickAddOpen((prev) => {
      const next = !prev;
      if (next) {
        setIsOpen(true);
      } else {
        setQuickAddTitle("");
      }
      return next;
    });
  }

  async function handleQuickAddSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating || disabled) return;

    const trimmed = quickAddTitle.trim();
    if (trimmed.length === 0) {
      quickAddInputRef.current?.focus();
      return;
    }
    if (
      trimmed.length < QUICK_ADD_TITLE_MIN ||
      trimmed.length > QUICK_ADD_TITLE_MAX
    ) {
      const message = i18n.t("task:subtasks.errors.titleLength", {
        min: QUICK_ADD_TITLE_MIN,
        max: QUICK_ADD_TITLE_MAX,
      });
      toast.error(message);
      quickAddInputRef.current?.focus();
      return;
    }

    const defaultColumn = resolveSubtaskDefaultColumn(columns);
    if (!defaultColumn) {
      const message = i18n.t("task:subtasks.errors.create");
      toast.error(message);
      return;
    }

    setCreating(true);
    try {
      await createTask(db, {
        projectId: task.projectId,
        columnId: defaultColumn.id,
        parentId: task.id,
        title: trimmed,
      });
      setQuickAddTitle("");
      quickAddInputRef.current?.focus();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : i18n.t("task:subtasks.errors.create"),
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleAttachExisting(chosenTaskId: string): Promise<boolean> {
    try {
      await setTaskParent(db, chosenTaskId, task.id);
      setIsOpen(true);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : i18n.t("task:subtasks.errors.attach"),
      );
      return false;
    }
  }

  async function handleDetach(subtaskId: string) {
    if (detachingId || disabled) return;
    setDetachingId(subtaskId);
    try {
      await setTaskParent(db, subtaskId, null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : i18n.t("task:subtasks.errors.detach"),
      );
    } finally {
      setDetachingId(null);
    }
  }

  const totalCount = progress?.total ?? subtasks?.length ?? 0;
  const doneCount = progress?.done ?? 0;

  return (
    <>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <section className="flex flex-col gap-1">
          <SectionHeader
            title={
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  data-task-action="subtasks"
                  className="flex items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t("subtasks.title")}
                  {!isOpen && (
                    <ChevronRight
                      aria-hidden="true"
                      className="size-3 text-muted-foreground"
                    />
                  )}
                </button>
              </CollapsibleTrigger>
            }
            meta={
              totalCount > 0 && (
                <span
                  aria-label={t("subtasks.progressLabel", {
                    done: doneCount,
                    total: totalCount,
                  })}
                  className="inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums"
                >
                  <ListTree className="size-3" aria-hidden="true" />
                  {doneCount}/{totalCount}
                </span>
              )
            }
            action={
              !disabled && (
                <div className="flex items-center gap-1">
                  <TaskParentPicker
                    mode="subtask"
                    projectId={task.projectId}
                    projectSlug={projectSlug}
                    taskId={task.id}
                    columns={columns}
                    align="end"
                    onSelect={handleAttachExisting}
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-6.5 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <Link2 className="size-3" aria-hidden="true" />
                      <span>{t("subtasks.addExisting")}</span>
                    </Button>
                  </TaskParentPicker>
                  <SectionAddButton
                    data-task-action="addSubtask"
                    aria-label={t("subtasks.addNew")}
                    title={t("subtasks.addNew")}
                    aria-expanded={quickAddOpen}
                    onClick={handleToggleQuickAdd}
                  />
                </div>
              )
            }
          />

          <CollapsibleContent>
            {subtasks === undefined ? null : (
              <div className="flex flex-col gap-1">
                {subtasks.length > 0 ? (
                  <div className="flex flex-col">
                    {subtasks.map((subtask) => {
                      const subtaskArchived = isTaskArchived(subtask);
                      const subtaskIsFinal = finalColumnIds.has(
                        subtask.columnId,
                      );
                      const dueStatus = subtask.dueDate
                        ? getDueDateStatus(subtask.dueDate, subtaskIsFinal)
                        : null;
                      const DueIcon =
                        dueStatus === "overdue"
                          ? CalendarX
                          : dueStatus === "due-soon"
                            ? CalendarClock
                            : Calendar;

                      return (
                        <div key={subtask.id} className={sectionRowClass}>
                          <TaskColumnPopover
                            task={subtask}
                            columns={columns}
                            disabled={disabled || subtaskArchived}
                          >
                            <button
                              type="button"
                              disabled={disabled || subtaskArchived}
                              aria-label={t("subtasks.changeColumn", {
                                title: subtask.title,
                              })}
                              className="flex size-6 shrink-0 items-center justify-center rounded-md outline-none transition-colors hover:bg-background/60 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-60"
                            >
                              {getColumnIcon(subtask.status, subtaskIsFinal)}
                            </button>
                          </TaskColumnPopover>

                          <span className="shrink-0 font-mono text-xs text-muted-foreground/80">
                            {taskKey(projectSlug, subtask.number)}
                          </span>

                          <button
                            type="button"
                            onClick={() => onSelectTask(subtask.id)}
                            className={cn(
                              "min-w-0 flex-1 cursor-pointer truncate text-left text-[13px] outline-none focus-visible:underline",
                              subtaskArchived || subtaskIsFinal
                                ? "text-muted-foreground"
                                : "text-foreground/90 hover:text-foreground",
                            )}
                          >
                            {subtask.title}
                          </button>

                          {subtaskArchived && (
                            <Badge
                              variant="secondary"
                              className="h-4 shrink-0 gap-1 px-1.5 text-[10px]"
                            >
                              <Archive
                                className="size-2.5"
                                aria-hidden="true"
                              />
                              {t("drawer.archived")}
                            </Badge>
                          )}

                          {subtask.priority !== "no-priority" && (
                            <span
                              className="flex shrink-0 items-center"
                              title={priorityNames[subtask.priority]}
                            >
                              {getPriorityIcon(subtask.priority, "size-3.5!")}
                            </span>
                          )}

                          {subtask.dueDate && dueStatus && (
                            <span
                              title={formatMediumDate(
                                parseLocalDate(subtask.dueDate),
                              )}
                              className={cn(
                                "flex shrink-0 items-center gap-1 text-[11px]",
                                DUE_DATE_CLASS[dueStatus],
                              )}
                            >
                              <DueIcon className="size-3" aria-hidden="true" />
                              <span>
                                {formatDateShort(
                                  parseLocalDate(subtask.dueDate),
                                )}
                              </span>
                            </span>
                          )}

                          {!disabled && (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <button
                                    type="button"
                                    aria-label={t("subtasks.rowActions")}
                                    className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 outline-none transition-opacity hover:bg-background/60 hover:text-foreground focus-visible:opacity-100 data-popup-open:opacity-100 group-hover:opacity-100"
                                  >
                                    <MoreHorizontal
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                }
                              />
                              <DropdownMenuContent align="end" className="w-44">
                                {!subtaskArchived && (
                                  <DropdownMenuItem
                                    disabled={detachingId === subtask.id}
                                    onClick={() =>
                                      void handleDetach(subtask.id)
                                    }
                                  >
                                    <Unlink aria-hidden="true" />
                                    {t("subtasks.detach")}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() =>
                                    setDeleteTarget({
                                      id: subtask.id,
                                      title: subtask.title,
                                    })
                                  }
                                >
                                  <Trash2 aria-hidden="true" />
                                  {t("subtasks.delete")}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  !quickAddOpen && (
                    <p className="px-2 py-1 text-xs text-muted-foreground">
                      {t("subtasks.empty")}
                    </p>
                  )
                )}

                {quickAddOpen && !disabled && (
                  <form
                    onSubmit={(event) => void handleQuickAddSubmit(event)}
                    className="px-1 pt-0.5"
                  >
                    <Input
                      ref={quickAddInputRef}
                      size="sm"
                      value={quickAddTitle}
                      maxLength={QUICK_ADD_TITLE_MAX}
                      placeholder={t("subtasks.quickAddPlaceholder")}
                      aria-label={t("subtasks.quickAddAriaLabel")}
                      onChange={(event) => setQuickAddTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.preventDefault();
                          setQuickAddOpen(false);
                          setQuickAddTitle("");
                        }
                      }}
                    />
                  </form>
                )}
              </div>
            )}
          </CollapsibleContent>
        </section>
      </Collapsible>

      {deleteTarget && (
        <TaskDeleteDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          taskId={deleteTarget.id}
          taskTitle={deleteTarget.title}
          onDeleted={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
