import { useLiveQuery } from "dexie-react-hooks";
import { Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getColumnIcon } from "@/lib/column";
import { db } from "@/lib/db/db";
import type { Column } from "@/lib/db/schema";
import {
  getEligibleParentCandidates,
  getEligibleSubtaskCandidates,
} from "@/lib/db/tasks";
import { i18n } from "@/lib/i18n";
import { taskKey } from "@/lib/task-key";
import { toast } from "@/lib/toast";
import { filterCandidateTasks } from "./subtask-helpers";

export type TaskPickerMode = "parent" | "subtask";

/**
 * Searchable popover listing eligible same-project tasks for linking as a
 * parent task or attaching as a subtask. Supports trigger-wrapped mode or
 * controlled anchor mode (used when launched from a dropdown menu).
 */
export default function TaskParentPicker({
  mode,
  projectId,
  projectSlug,
  taskId,
  columns,
  selectedParentId,
  onSelect,
  disabled = false,
  align = "start",
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  anchor,
  children,
}: {
  mode: TaskPickerMode;
  projectId: string;
  projectSlug: string;
  taskId: string;
  columns: Column[];
  selectedParentId?: string;
  onSelect: (chosenTaskId: string) => Promise<boolean | void> | boolean | void;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  anchor?: React.ComponentProps<typeof PopoverContent>["anchor"];
  children?: React.ReactNode;
}) {
  const { t } = useTranslation("task");
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [pending, setPending] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isControlled = controlledOpen !== undefined;
  const open = !disabled && (isControlled ? controlledOpen : uncontrolledOpen);

  function handleOpenChange(next: boolean) {
    if (!isControlled) {
      setUncontrolledOpen(next);
    }
    controlledOnOpenChange?.(next);
  }

  useEffect(() => {
    if (!open) {
      setSearchValue("");
      return undefined;
    }
    const timer = setTimeout(() => searchInputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [open]);

  const candidates = useLiveQuery(() => {
    if (!open) return undefined;
    return mode === "parent"
      ? getEligibleParentCandidates(db, projectId, taskId)
      : getEligibleSubtaskCandidates(db, projectId, taskId);
  }, [open, mode, projectId, taskId]);

  const finalColumnIds = useMemo(
    () =>
      new Set(
        columns.filter((column) => column.isFinal).map((column) => column.id),
      ),
    [columns],
  );

  const filteredCandidates = useMemo(
    () => filterCandidateTasks(candidates ?? [], projectSlug, searchValue),
    [candidates, projectSlug, searchValue],
  );

  async function handleSelect(chosenTaskId: string) {
    if (pending || disabled) return;
    setPending(true);
    try {
      const result = await onSelect(chosenTaskId);
      if (result !== false) {
        handleOpenChange(false);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : mode === "parent"
            ? i18n.t("task:parentPill.errors.change")
            : i18n.t("task:subtasks.errors.attach"),
      );
    } finally {
      setPending(false);
    }
  }

  if (disabled) {
    return children ? <>{children}</> : null;
  }

  const emptyMessage =
    mode === "parent"
      ? t("subtasks.picker.emptyParent")
      : t("subtasks.picker.emptySubtask");

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {children ? <PopoverTrigger asChild>{children}</PopoverTrigger> : null}
      <PopoverContent anchor={anchor} align={align} className="w-72 p-0">
        <div className="border-b border-border p-2">
          <Input
            ref={searchInputRef}
            type="search"
            size="sm"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder={t("subtasks.picker.searchPlaceholder")}
            aria-label={t("subtasks.picker.searchPlaceholder")}
          />
        </div>

        <div className="max-h-60 overflow-y-auto py-1">
          {candidates === undefined ? null : candidates.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-muted-foreground">
              {emptyMessage}
            </p>
          ) : filteredCandidates.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-muted-foreground">
              {t("subtasks.picker.noMatches")}
            </p>
          ) : (
            filteredCandidates.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                disabled={pending}
                onClick={() => void handleSelect(candidate.id)}
                className="flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left outline-none transition-colors hover:bg-accent focus-visible:bg-accent disabled:pointer-events-none disabled:opacity-50"
              >
                <span className="shrink-0">
                  {getColumnIcon(
                    candidate.status,
                    finalColumnIds.has(candidate.columnId),
                  )}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {taskKey(projectSlug, candidate.number)}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs text-foreground">
                  {candidate.title}
                </span>
                {selectedParentId === candidate.id && (
                  <Check
                    className="ml-auto size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
