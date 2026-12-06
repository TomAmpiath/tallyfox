import { describe, expect, it } from "vitest";
import { columnSlug, type Label, type Task } from "@/lib/db/schema";
import {
  countActiveBoardFilters,
  EMPTY_BOARD_FILTERS,
  filterBoardGrouping,
  normalizeBoardFilters,
  taskMatchesBoardFilters,
  toggleHideSubtasks,
  type BoardFilterContext,
} from "./board-filter-model";

const context: BoardFilterContext = {
  query: "",
  today: new Date(2026, 11, 6),
  weekStartsOn: 1,
};

function makeTask(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    projectId: "proj-1",
    columnId: "col-todo",
    status: columnSlug("to-do"),
    title: `Task ${id}`,
    description: "",
    position: 0,
    number: 1,
    priority: "no-priority",
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

describe("board-filter-model hideSubtasks", () => {
  it("defaults hideSubtasks to false and preserves valid boolean values on normalize", () => {
    expect(EMPTY_BOARD_FILTERS.hideSubtasks).toBe(false);
    expect(normalizeBoardFilters(undefined)).toEqual(EMPTY_BOARD_FILTERS);
    expect(normalizeBoardFilters({ labels: ["lbl-1"] })).toEqual({
      status: null,
      priority: null,
      labels: ["lbl-1"],
      dueDate: null,
      negated: null,
      hideSubtasks: false,
    });
    expect(normalizeBoardFilters({ hideSubtasks: "yes" }).hideSubtasks).toBe(
      false,
    );
    expect(normalizeBoardFilters({ hideSubtasks: true }).hideSubtasks).toBe(
      true,
    );
  });

  it("toggles hideSubtasks without altering other filters", () => {
    const base = {
      ...EMPTY_BOARD_FILTERS,
      priority: ["high"],
    };
    const hidden = toggleHideSubtasks(base);
    expect(hidden).toEqual({
      ...base,
      hideSubtasks: true,
    });
    expect(base.hideSubtasks).toBe(false);
    expect(toggleHideSubtasks(hidden)).toEqual(base);
  });

  it("counts hideSubtasks in active filter count", () => {
    expect(countActiveBoardFilters(EMPTY_BOARD_FILTERS)).toBe(0);
    expect(
      countActiveBoardFilters({ ...EMPTY_BOARD_FILTERS, hideSubtasks: true }),
    ).toBe(1);
    expect(
      countActiveBoardFilters({
        ...EMPTY_BOARD_FILTERS,
        labels: ["lbl-1", "lbl-2"],
        negated: ["labels"],
        hideSubtasks: true,
      }),
    ).toBe(2);
  });

  it("matches and filters out subtasks when hideSubtasks is enabled", () => {
    const parent = makeTask("parent-1", { number: 1, priority: "high" });
    const standalone = makeTask("standalone-1", { number: 2, priority: "low" });
    const subtask = makeTask("sub-1", {
      number: 3,
      parentId: "parent-1",
      priority: "high",
    });

    expect(
      taskMatchesBoardFilters(subtask, undefined, EMPTY_BOARD_FILTERS, context),
    ).toBe(true);

    const hideFilters = { ...EMPTY_BOARD_FILTERS, hideSubtasks: true };
    expect(
      taskMatchesBoardFilters(parent, undefined, hideFilters, context),
    ).toBe(true);
    expect(
      taskMatchesBoardFilters(standalone, undefined, hideFilters, context),
    ).toBe(true);
    expect(
      taskMatchesBoardFilters(subtask, undefined, hideFilters, context),
    ).toBe(false);

    const grouping = new Map<string, Task[]>([
      ["col-todo", [parent, standalone, subtask]],
    ]);
    const labelsByTask = new Map<string, Label[]>();
    const filtered = filterBoardGrouping(
      grouping,
      labelsByTask,
      { ...hideFilters, priority: ["high"] },
      context,
    );
    expect(filtered.get("col-todo")?.map((task) => task.id)).toEqual([
      "parent-1",
    ]);
  });
});
