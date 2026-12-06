import type { Column, Task } from "@/lib/db/schema";
import { taskKey } from "@/lib/task-key";

/**
 * Picks the landing column for inline quick-added subtasks: `to-do` when
 * present, otherwise the first non-final column, then the first column.
 */
export function resolveSubtaskDefaultColumn(
  columns: Column[],
): Column | undefined {
  return (
    columns.find((column) => column.slug === "to-do") ??
    columns.find((column) => !column.isFinal) ??
    columns[0]
  );
}

/**
 * Filters candidate tasks by task key or title (case-insensitive).
 */
export function filterCandidateTasks(
  candidates: Task[],
  projectSlug: string,
  query: string,
): Task[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return candidates;
  return candidates.filter((candidate) => {
    const key = taskKey(projectSlug, candidate.number).toLowerCase();
    return (
      key.includes(normalized) ||
      candidate.title.toLowerCase().includes(normalized)
    );
  });
}
