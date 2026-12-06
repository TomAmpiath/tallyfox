import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  countTaskSubtasks,
  createTask,
  deleteTask,
  duplicateTask,
  getEligibleParentCandidates,
  getEligibleSubtaskCandidates,
  getOpenTasks,
  getProjectParentSummaries,
  getProjectSubtaskStats,
  getProjectTaskHierarchy,
  getSubtaskProgress,
  getTask,
  getTaskSubtasks,
  moveTaskToColumn,
  ParentCompletionBlockedError,
  reorderTasks,
  rescheduleTask,
  setTaskParent,
  updateTaskDescription,
  updateTaskDueDate,
  updateTaskPriority,
  updateTaskStartDate,
  updateTaskTitle,
} from "./tasks";
import { NanoboardDB } from "./db";
import {
  buildTestContents,
  createTestDb,
  makeColumn,
  makeProject,
  makeTask,
  seedTestDb,
  TEST_NOW,
  type TestDbContents,
} from "./test-db";
import { columnSlug, startDate, type DueDateString } from "./schema";

function buildOpenTasksContents(): TestDbContents {
  const base = buildTestContents();
  return {
    ...base,
    projects: [
      ...base.projects,
      makeProject({ id: "project-2", name: "Second project", slug: "SP" }),
    ],
    columns: [
      ...base.columns,
      makeColumn({
        id: "column-4",
        projectId: "project-2",
        name: "Backlog",
        slug: columnSlug("backlog"),
        position: 0,
      }),
    ],
    tasks: [
      ...base.tasks,
      makeTask({
        id: "task-3",
        columnId: "column-3",
        status: columnSlug("done"),
        title: "Finished task",
        number: 3,
        dueDate: "2026-01-31" as DueDateString,
      }),
      makeTask({
        id: "task-4",
        title: "Filed task",
        number: 4,
        dueDate: "2026-01-31" as DueDateString,
        archivedAt: TEST_NOW,
      }),
      makeTask({
        id: "task-5",
        projectId: "project-2",
        columnId: "column-4",
        title: "Other project task",
        number: 1,
        dueDate: "2026-01-30" as DueDateString,
      }),
      makeTask({
        id: "task-6",
        title: "Far future task",
        number: 5,
        dueDate: "2026-03-31" as DueDateString,
      }),
    ],
  };
}

describe("getOpenTasks", () => {
  let db: NanoboardDB;

  beforeEach(async () => {
    db = createTestDb();
    await seedTestDb(db, buildOpenTasksContents());
  });

  afterEach(async () => {
    vi.useRealTimers();
    await db.close();
  });

  it("returns open tasks due in the window across all projects, with slugs", async () => {
    const tasks = await getOpenTasks(
      db,
      "2026-01-28" as DueDateString,
      "2026-01-31" as DueDateString,
    );

    expect(tasks.map((task) => task.id).sort()).toEqual(["task-2", "task-5"]);
    expect(tasks.find((task) => task.id === "task-2")?.projectSlug).toBe("TP");
    expect(tasks.find((task) => task.id === "task-5")?.projectSlug).toBe("SP");
  });

  it("excludes tasks in final columns and archived tasks", async () => {
    const ids = (
      await getOpenTasks(
        db,
        "2026-01-28" as DueDateString,
        "2026-01-31" as DueDateString,
      )
    ).map((task) => task.id);

    expect(ids).not.toContain("task-3");
    expect(ids).not.toContain("task-4");
  });

  it("keeps tasks due outside the window out of the result", async () => {
    const ids = (
      await getOpenTasks(
        db,
        "2026-01-28" as DueDateString,
        "2026-01-31" as DueDateString,
      )
    ).map((task) => task.id);

    expect(ids).not.toContain("task-6");
  });
});

function buildShiftContents(): TestDbContents {
  const base = buildTestContents();
  return {
    ...base,
    tasks: [
      ...base.tasks,
      makeTask({
        id: "task-start-only",
        title: "Start only",
        number: 3,
        startDate: startDate("2026-01-10"),
      }),
      makeTask({
        id: "task-inverted",
        title: "Inverted range",
        number: 4,
        startDate: startDate("2026-02-10"),
        dueDate: "2026-02-01" as DueDateString,
      }),
    ],
  };
}

describe("rescheduleTask", () => {
  let db: NanoboardDB;

  beforeEach(async () => {
    db = createTestDb();
    await seedTestDb(db, buildShiftContents());
  });

  afterEach(async () => {
    vi.useRealTimers();
    await db.close();
  });

  it("move: shifts both dates together, preserving duration", async () => {
    await rescheduleTask(db, "task-2", "move", 5);

    const shifted = await db.tasks.get("task-2");
    expect(shifted?.startDate).toBe("2026-01-07");
    expect(shifted?.dueDate).toBe("2026-02-05");
  });

  it("move: shifts backwards across month and year boundaries", async () => {
    await rescheduleTask(db, "task-2", "move", -12);

    const shifted = await db.tasks.get("task-2");
    expect(shifted?.startDate).toBe("2025-12-21");
    expect(shifted?.dueDate).toBe("2026-01-19");
  });

  it("move: shifts only the due date of a due-only task", async () => {
    await db.tasks.add(
      makeTask({
        id: "task-due-only",
        title: "Due only",
        number: 5,
        dueDate: "2026-01-31" as DueDateString,
      }),
    );

    await rescheduleTask(db, "task-due-only", "move", 7);

    const shifted = await db.tasks.get("task-due-only");
    expect(shifted?.startDate).toBeUndefined();
    expect(shifted?.dueDate).toBe("2026-02-07");
  });

  it("move: shifts only the start date of a start-only task", async () => {
    await rescheduleTask(db, "task-start-only", "move", -4);

    const shifted = await db.tasks.get("task-start-only");
    expect(shifted?.startDate).toBe("2026-01-06");
    expect(shifted?.dueDate).toBeUndefined();
  });

  it("resize-start: moves start on a two-dated task and clamps at due date (min 1-day bar)", async () => {
    await rescheduleTask(db, "task-2", "resize-start", 3);
    expect((await db.tasks.get("task-2"))?.startDate).toBe("2026-01-05");
    expect((await db.tasks.get("task-2"))?.dueDate).toBe("2026-01-31");

    await rescheduleTask(db, "task-2", "resize-start", 99);
    expect((await db.tasks.get("task-2"))?.startDate).toBe("2026-01-31");
    expect((await db.tasks.get("task-2"))?.dueDate).toBe("2026-01-31");
  });

  it("resize-start: sets missing start endpoint on a due-only bar, clamped to <= due", async () => {
    await db.tasks.add(
      makeTask({
        id: "task-due-a",
        title: "Due A",
        number: 5,
        dueDate: "2026-10-22" as DueDateString,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "task-due-b",
        title: "Due B",
        number: 6,
        dueDate: "2026-10-22" as DueDateString,
      }),
    );

    await rescheduleTask(db, "task-due-a", "resize-start", -3);
    expect((await db.tasks.get("task-due-a"))?.startDate).toBe("2026-10-19");
    expect((await db.tasks.get("task-due-a"))?.dueDate).toBe("2026-10-22");

    await rescheduleTask(db, "task-due-b", "resize-start", 4);
    expect((await db.tasks.get("task-due-b"))?.startDate).toBe("2026-10-22");
    expect((await db.tasks.get("task-due-b"))?.dueDate).toBe("2026-10-22");
  });

  it("resize-start: shifts start-only bar left and pins rightward drags as a no-op", async () => {
    await rescheduleTask(db, "task-start-only", "resize-start", 3);
    expect((await db.tasks.get("task-start-only"))?.startDate).toBe(
      "2026-01-10",
    );
    expect((await db.tasks.get("task-start-only"))?.updatedAt).toBe(TEST_NOW);

    await rescheduleTask(db, "task-start-only", "resize-start", -3);
    expect((await db.tasks.get("task-start-only"))?.startDate).toBe(
      "2026-01-07",
    );
    expect((await db.tasks.get("task-start-only"))?.dueDate).toBeUndefined();
  });

  it("resize-end: moves due on a two-dated task and clamps at start date (min 1-day bar)", async () => {
    await rescheduleTask(db, "task-2", "resize-end", 5);
    expect((await db.tasks.get("task-2"))?.dueDate).toBe("2026-02-05");

    await rescheduleTask(db, "task-2", "resize-end", -99);
    expect((await db.tasks.get("task-2"))?.startDate).toBe("2026-01-02");
    expect((await db.tasks.get("task-2"))?.dueDate).toBe("2026-01-02");
  });

  it("resize-end: sets missing due endpoint on a start-only bar, clamped to >= start", async () => {
    await db.tasks.add(
      makeTask({
        id: "task-start-b",
        title: "Start B",
        number: 5,
        startDate: startDate("2026-10-22"),
      }),
    );

    await rescheduleTask(db, "task-start-only", "resize-end", 4);
    expect((await db.tasks.get("task-start-only"))?.dueDate).toBe("2026-01-14");

    await rescheduleTask(db, "task-start-b", "resize-end", -2);
    expect((await db.tasks.get("task-start-b"))?.dueDate).toBe("2026-10-22");
  });

  it("resize-end: shifts due-only bar right and pins leftward drags as a no-op", async () => {
    await db.tasks.add(
      makeTask({
        id: "task-due-only",
        title: "Due only",
        number: 5,
        dueDate: "2026-10-22" as DueDateString,
      }),
    );

    await rescheduleTask(db, "task-due-only", "resize-end", -10);
    expect((await db.tasks.get("task-due-only"))?.dueDate).toBe("2026-10-22");
    expect((await db.tasks.get("task-due-only"))?.updatedAt).toBe(TEST_NOW);

    await rescheduleTask(db, "task-due-only", "resize-end", 5);
    expect((await db.tasks.get("task-due-only"))?.dueDate).toBe("2026-10-27");
    expect((await db.tasks.get("task-due-only"))?.startDate).toBeUndefined();
  });

  it("leaves an undated task and zero delta untouched", async () => {
    await rescheduleTask(db, "task-1", "move", 9);
    await rescheduleTask(db, "task-1", "resize-start", -3);
    await rescheduleTask(db, "task-2", "move", 0);

    expect((await db.tasks.get("task-1"))?.updatedAt).toBe(TEST_NOW);
    expect((await db.tasks.get("task-2"))?.updatedAt).toBe(TEST_NOW);
  });

  it("bumps updatedAt once and leaves createdAt alone", async () => {
    const before = await db.tasks.get("task-2");
    await rescheduleTask(db, "task-2", "move", 1);

    const shifted = await db.tasks.get("task-2");
    expect(shifted?.updatedAt).toBeGreaterThan(before?.updatedAt ?? 0);
    expect(shifted?.createdAt).toBe(before?.createdAt);
  });

  it("rejects a non-integer delta, an inverted range, or a missing task", async () => {
    await expect(rescheduleTask(db, "task-2", "move", 1.5)).rejects.toThrow();
    await expect(
      rescheduleTask(db, "task-inverted", "move", 30),
    ).rejects.toThrow("Start date cannot be after due date.");
    await expect(
      rescheduleTask(db, "task-inverted", "resize-start", -1),
    ).rejects.toThrow("Start date cannot be after due date.");
    await expect(rescheduleTask(db, "nope", "move", 1)).rejects.toThrow(
      "Task not found.",
    );

    expect((await db.tasks.get("task-2"))?.updatedAt).toBe(TEST_NOW);
    expect((await db.tasks.get("task-inverted"))?.updatedAt).toBe(TEST_NOW);
  });
});

describe("updateTaskStartDate & updateTaskDueDate", () => {
  let db: NanoboardDB;

  beforeEach(async () => {
    db = createTestDb();
    await seedTestDb(db, buildShiftContents());
  });

  afterEach(async () => {
    vi.useRealTimers();
    await db.close();
  });

  it("sets and clears start/due dates while enforcing start <= due", async () => {
    await updateTaskStartDate(db, "task-2", startDate("2026-01-10"));
    expect((await db.tasks.get("task-2"))?.startDate).toBe("2026-01-10");

    await expect(
      updateTaskStartDate(db, "task-2", startDate("2026-02-01")),
    ).rejects.toThrow("Start date cannot be after due date.");

    await expect(
      updateTaskDueDate(db, "task-2", "2026-01-05" as DueDateString),
    ).rejects.toThrow("Start date cannot be after due date.");

    await updateTaskStartDate(db, "task-2", null);
    await updateTaskDueDate(db, "task-2", null);
    const cleared = await db.tasks.get("task-2");
    expect(cleared?.startDate).toBeUndefined();
    expect(cleared?.dueDate).toBeUndefined();
  });
});

describe("task CRUD, moving, reordering, duplicating, and deleting", () => {
  let db: NanoboardDB;

  beforeEach(async () => {
    db = createTestDb();
    await seedTestDb(db, buildTestContents());
  });

  afterEach(async () => {
    vi.useRealTimers();
    await db.close();
  });

  it("creates a task with sequential number, next column position, and same-project labels", async () => {
    const id = await createTask(db, {
      projectId: "project-1",
      columnId: "column-1",
      title: "  Write docs  ",
      priority: "high",
      startDate: startDate("2026-02-01"),
      dueDate: "2026-02-05" as DueDateString,
      labelIds: ["label-bug", "label-bug"],
    });

    const created = await getTask(db, id);
    expect(created).toMatchObject({
      title: "Write docs",
      status: "backlog",
      number: 3,
      position: 1,
      priority: "high",
      startDate: "2026-02-01",
      dueDate: "2026-02-05",
    });
    expect((await db.projects.get("project-1"))?.lastTaskNumber).toBe(3);
    expect(
      (await db.taskLabels.where("taskId").equals(id).toArray()).map(
        (j) => j.labelId,
      ),
    ).toEqual(["label-bug"]);
  });

  it("rejects invalid title, inverted dates, or cross-project label on createTask", async () => {
    await db.projects.add(
      makeProject({ id: "project-2", name: "Other", slug: "OT", position: 1 }),
    );
    await db.labels.add({
      id: "other-label",
      projectId: "project-2",
      name: "foreign",
      color: "red",
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    });

    await expect(
      createTask(db, {
        projectId: "project-1",
        columnId: "column-1",
        title: "ab",
      }),
    ).rejects.toThrow();
    await expect(
      createTask(db, {
        projectId: "project-1",
        columnId: "column-1",
        title: "Inverted",
        startDate: startDate("2026-02-10"),
        dueDate: "2026-02-01" as DueDateString,
      }),
    ).rejects.toThrow("Start date cannot be after due date.");
    await expect(
      createTask(db, {
        projectId: "project-1",
        columnId: "column-1",
        title: "Foreign label",
        labelIds: ["other-label"],
      }),
    ).rejects.toThrow("Label and task must belong to the same project.");
  });

  it("updates title, description, and priority while skipping unchanged title writes", async () => {
    await updateTaskTitle(db, "task-1", "  Test task  ");
    expect((await getTask(db, "task-1"))?.updatedAt).toBe(TEST_NOW);

    await updateTaskTitle(db, "task-1", "Renamed task");
    await updateTaskDescription(db, "task-1", "Updated body");
    await updateTaskPriority(db, "task-1", "urgent");

    expect(await getTask(db, "task-1")).toMatchObject({
      title: "Renamed task",
      description: "Updated body",
      priority: "urgent",
    });
  });

  it("moves a task to another column by slug, syncing status and appending position", async () => {
    await moveTaskToColumn(db, "task-1", columnSlug("in-progress"));
    expect(await getTask(db, "task-1")).toMatchObject({
      columnId: "column-2",
      status: "in-progress",
      position: 1,
    });

    await expect(
      moveTaskToColumn(db, "task-1", columnSlug("nonexistent")),
    ).rejects.toThrow('Unknown column "nonexistent" in this project.');
  });

  it("reorders tasks atomically across columns and validates membership", async () => {
    await reorderTasks(db, "project-1", [
      { id: "task-2", position: 0, status: columnSlug("backlog") },
      { id: "task-1", position: 1 },
    ]);

    expect(await getTask(db, "task-2")).toMatchObject({
      columnId: "column-1",
      status: "backlog",
      position: 0,
    });
    expect((await getTask(db, "task-1"))?.position).toBe(1);

    await expect(
      reorderTasks(db, "project-1", [
        { id: "task-1", position: 0 },
        { id: "task-1", position: 1 },
      ]),
    ).rejects.toThrow("Task IDs must be unique.");
    await expect(
      reorderTasks(db, "project-1", [{ id: "task-1", position: -1 }]),
    ).rejects.toThrow("Positions must be integers at or above 0.");
  });

  it("duplicates a task in place with a fresh number and deletes a task with its joins and resources", async () => {
    const copyId = await duplicateTask(db, "task-2", "Copy of task 2");
    expect(await getTask(db, copyId)).toMatchObject({
      title: "Copy of task 2",
      columnId: "column-2",
      status: "in-progress",
      number: 3,
      position: 1,
      priority: "high",
      startDate: "2026-01-02",
      dueDate: "2026-01-31",
    });

    await deleteTask(db, "task-1");
    expect(await getTask(db, "task-1")).toBeUndefined();
    expect(await db.taskLabels.where("taskId").equals("task-1").count()).toBe(
      0,
    );
    expect(
      await db.taskResources.where("taskId").equals("task-1").count(),
    ).toBe(0);
    // Project task counter never rewinds.
    expect((await db.projects.get("project-1"))?.lastTaskNumber).toBe(3);
  });
});

describe("subtasks & parent-child invariants", () => {
  let db: NanoboardDB;

  beforeEach(async () => {
    db = createTestDb();
    await seedTestDb(db, buildTestContents());
  });

  afterEach(async () => {
    vi.useRealTimers();
    await db.close();
  });

  it("creates a subtask with an indexed parentId and omits parentId when unset or null", async () => {
    const childId = await createTask(db, {
      projectId: "project-1",
      columnId: "column-2",
      parentId: "task-1",
      title: "Subtask one",
    });
    const standaloneFromNullId = await createTask(db, {
      projectId: "project-1",
      columnId: "column-1",
      parentId: null,
      title: "Standalone null parent",
    });
    const standaloneDefaultId = await createTask(db, {
      projectId: "project-1",
      columnId: "column-1",
      title: "Standalone default",
    });

    const child = await getTask(db, childId);
    const standaloneNull = await getTask(db, standaloneFromNullId);
    const standaloneDefault = await getTask(db, standaloneDefaultId);

    expect(child?.parentId).toBe("task-1");
    expect(standaloneNull).toBeDefined();
    expect("parentId" in standaloneNull!).toBe(false);
    expect(standaloneDefault).toBeDefined();
    expect("parentId" in standaloneDefault!).toBe(false);

    const indexedChildren = await db.tasks
      .where("parentId")
      .equals("task-1")
      .toArray();
    expect(indexedChildren.map((task) => task.id)).toEqual([childId]);
  });

  it("rejects invalid parentId on createTask (missing, cross-project, nested, archived) without side effects", async () => {
    await db.projects.add(
      makeProject({ id: "project-2", name: "Other", slug: "OT", position: 1 }),
    );
    await db.columns.add(
      makeColumn({
        id: "column-p2",
        projectId: "project-2",
        name: "Backlog",
        slug: columnSlug("backlog"),
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "foreign-parent",
        projectId: "project-2",
        columnId: "column-p2",
        number: 1,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "existing-subtask",
        parentId: "task-1",
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "archived-parent",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 4,
        archivedAt: TEST_NOW,
      }),
    );
    await db.projects.update("project-1", { lastTaskNumber: 4 });

    const taskCountBefore = await db.tasks.count();

    await expect(
      createTask(db, {
        projectId: "project-1",
        columnId: "column-1",
        parentId: "missing-parent",
        title: "Orphan child",
      }),
    ).rejects.toThrow("Parent task not found.");

    await expect(
      createTask(db, {
        projectId: "project-1",
        columnId: "column-1",
        parentId: "foreign-parent",
        title: "Cross project child",
      }),
    ).rejects.toThrow(/same project/i);

    await expect(
      createTask(db, {
        projectId: "project-1",
        columnId: "column-1",
        parentId: "existing-subtask",
        title: "Grandchild attempt",
      }),
    ).rejects.toThrow();

    await expect(
      createTask(db, {
        projectId: "project-1",
        columnId: "column-1",
        parentId: "archived-parent",
        title: "Child of archived",
      }),
    ).rejects.toThrow("Cannot link subtasks to an archived task.");

    expect(await db.tasks.count()).toBe(taskCountBefore);
    expect((await db.projects.get("project-1"))?.lastTaskNumber).toBe(4);
  });

  it("setTaskParent attaches, reparents, detaches (removing parentId property), and skips no-ops", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(TEST_NOW + 1000);

    // No-op detach on already standalone task leaves updatedAt untouched.
    await setTaskParent(db, "task-2", null);
    expect((await getTask(db, "task-2"))?.updatedAt).toBe(TEST_NOW);

    // Attach to task-1.
    await setTaskParent(db, "task-2", "task-1");
    let updated = await getTask(db, "task-2");
    expect(updated?.parentId).toBe("task-1");
    expect(updated?.updatedAt).toBe(TEST_NOW + 1000);

    // No-op attach to same parent leaves updatedAt untouched.
    vi.setSystemTime(TEST_NOW + 2000);
    await setTaskParent(db, "task-2", "task-1");
    expect((await getTask(db, "task-2"))?.updatedAt).toBe(TEST_NOW + 1000);

    // Reparent to another top-level task (including one that already has a subtask).
    await db.tasks.add(
      makeTask({ id: "parent-2", title: "Second parent", number: 3 }),
    );
    await db.tasks.add(
      makeTask({
        id: "parent-2-child",
        parentId: "parent-2",
        title: "Existing child",
        number: 4,
      }),
    );
    vi.setSystemTime(TEST_NOW + 3000);
    await setTaskParent(db, "task-2", "parent-2");
    updated = await getTask(db, "task-2");
    expect(updated?.parentId).toBe("parent-2");
    expect(updated?.updatedAt).toBe(TEST_NOW + 3000);

    // Detaching an active subtask is allowed even if its current parent is archived.
    await db.tasks.update("parent-2", { archivedAt: TEST_NOW + 3500 });
    vi.setSystemTime(TEST_NOW + 4000);
    await setTaskParent(db, "task-2", null);
    updated = await getTask(db, "task-2");
    expect(updated).toBeDefined();
    expect("parentId" in updated!).toBe(false);
    expect(updated?.updatedAt).toBe(TEST_NOW + 4000);
  });

  it("setTaskParent rejects missing task, archived task, self-parent, cross-project, depth > 1, archived parent, and existing parent", async () => {
    await db.projects.add(
      makeProject({ id: "project-2", name: "Other", slug: "OT", position: 1 }),
    );
    await db.columns.add(
      makeColumn({
        id: "column-p2",
        projectId: "project-2",
        name: "Backlog",
        slug: columnSlug("backlog"),
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "foreign-task",
        projectId: "project-2",
        columnId: "column-p2",
        number: 1,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "parent-with-active-child",
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "active-child",
        parentId: "parent-with-active-child",
        number: 4,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "parent-with-archived-child",
        number: 5,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "archived-child",
        parentId: "parent-with-archived-child",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 6,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "archived-standalone",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 7,
        archivedAt: TEST_NOW,
      }),
    );

    await expect(setTaskParent(db, "missing-task", "task-1")).rejects.toThrow(
      "Task not found.",
    );

    await expect(
      setTaskParent(db, "archived-standalone", "task-1"),
    ).rejects.toThrow("Archived tasks cannot be modified.");
    await expect(setTaskParent(db, "archived-child", null)).rejects.toThrow(
      "Archived tasks cannot be modified.",
    );
    await expect(
      setTaskParent(db, "archived-child", "parent-with-archived-child"),
    ).rejects.toThrow("Archived tasks cannot be modified.");

    await expect(setTaskParent(db, "task-1", "task-1")).rejects.toThrow();
    await expect(setTaskParent(db, "task-1", "no-such-parent")).rejects.toThrow(
      "Parent task not found.",
    );
    await expect(setTaskParent(db, "task-1", "foreign-task")).rejects.toThrow(
      /same project/i,
    );
    await expect(setTaskParent(db, "task-1", "active-child")).rejects.toThrow();
    await expect(
      setTaskParent(db, "task-1", "archived-standalone"),
    ).rejects.toThrow("Cannot link subtasks to an archived task.");

    await expect(
      setTaskParent(db, "parent-with-active-child", "task-1"),
    ).rejects.toThrow();
    await expect(
      setTaskParent(db, "parent-with-archived-child", "task-1"),
    ).rejects.toThrow();

    expect((await getTask(db, "task-1"))?.parentId).toBeUndefined();
    expect(
      (await getTask(db, "parent-with-active-child"))?.parentId,
    ).toBeUndefined();
    expect(
      (await getTask(db, "parent-with-archived-child"))?.parentId,
    ).toBeUndefined();
    expect((await getTask(db, "archived-child"))?.parentId).toBe(
      "parent-with-archived-child",
    );
  });

  it("deleteTask atomically detaches all active and archived subtasks without deleting them", async () => {
    await db.tasks.add(
      makeTask({
        id: "active-child",
        parentId: "task-1",
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "archived-child",
        parentId: "task-1",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 4,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "other-child",
        parentId: "task-2",
        number: 5,
      }),
    );

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(TEST_NOW + 5000);

    await deleteTask(db, "task-1");

    expect(await getTask(db, "task-1")).toBeUndefined();
    const activeChild = await getTask(db, "active-child");
    const archivedChild = await getTask(db, "archived-child");
    expect(activeChild).toBeDefined();
    expect("parentId" in activeChild!).toBe(false);
    expect(activeChild?.updatedAt).toBe(TEST_NOW + 5000);

    expect(archivedChild).toBeDefined();
    expect("parentId" in archivedChild!).toBe(false);
    expect(archivedChild?.archivedAt).toBe(TEST_NOW);
    expect(archivedChild?.updatedAt).toBe(TEST_NOW + 5000);

    // Unrelated parent/child unaffected.
    const otherChild = await getTask(db, "other-child");
    expect(otherChild?.parentId).toBe("task-2");
    expect(otherChild?.updatedAt).toBe(TEST_NOW);

    // Deleting a subtask leaves its parent intact.
    await deleteTask(db, "other-child");
    expect(await getTask(db, "other-child")).toBeUndefined();
    expect((await getTask(db, "task-2"))?.updatedAt).toBe(TEST_NOW);
  });

  it("duplicateTask preserves valid parentId on subtask copies, omits stale parentId, and never clones subtasks of a parent", async () => {
    await db.tasks.add(
      makeTask({
        id: "sub-1",
        parentId: "task-1",
        title: "First subtask",
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-2",
        parentId: "task-1",
        title: "Second subtask",
        number: 4,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "stale-sub",
        parentId: "missing-parent",
        title: "Dangling link",
        number: 5,
      }),
    );
    await db.projects.update("project-1", { lastTaskNumber: 5 });

    // Duplicating a parent creates a standalone copy without cloning children.
    const parentCopyId = await duplicateTask(db, "task-1", "Parent copy");
    const parentCopy = await getTask(db, parentCopyId);
    expect(parentCopy).toBeDefined();
    expect("parentId" in parentCopy!).toBe(false);
    expect(await db.tasks.where("parentId").equals(parentCopyId).count()).toBe(
      0,
    );
    expect(await db.tasks.where("parentId").equals("task-1").count()).toBe(2);

    // Duplicating a subtask preserves its parentId.
    const subCopyId = await duplicateTask(db, "sub-1", "Subtask copy");
    const subCopy = await getTask(db, subCopyId);
    expect(subCopy?.parentId).toBe("task-1");
    expect(await db.tasks.where("parentId").equals("task-1").count()).toBe(3);

    // Duplicating a row with a missing parent omits parentId.
    const staleCopyId = await duplicateTask(db, "stale-sub");
    const staleCopy = await getTask(db, staleCopyId);
    expect(staleCopy).toBeDefined();
    expect("parentId" in staleCopy!).toBe(false);
  });

  it("duplicateTask creates a standalone copy when the source subtask's parent is archived", async () => {
    await db.tasks.add(
      makeTask({
        id: "archived-parent",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 3,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "active-sub",
        parentId: "archived-parent",
        title: "Subtask under archived parent",
        number: 4,
      }),
    );
    await db.projects.update("project-1", { lastTaskNumber: 4 });

    const copyId = await duplicateTask(db, "active-sub", "Duplicated copy");
    const copy = await getTask(db, copyId);
    expect(copy).toBeDefined();
    expect("parentId" in copy!).toBe(false);
    expect(
      await db.tasks.where("parentId").equals("archived-parent").count(),
    ).toBe(1);
  });

  it("getTaskSubtasks and countTaskSubtasks return active and archived subtasks ordered by number ascending", async () => {
    await db.tasks.add(
      makeTask({
        id: "sub-5",
        parentId: "task-1",
        number: 5,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-3",
        parentId: "task-1",
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-4-archived",
        parentId: "task-1",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 4,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "other-parent-sub",
        parentId: "task-2",
        number: 6,
      }),
    );

    const subtasks = await getTaskSubtasks(db, "task-1");
    expect(subtasks.map((task) => task.id)).toEqual([
      "sub-3",
      "sub-4-archived",
      "sub-5",
    ]);
    expect(await countTaskSubtasks(db, "task-1")).toBe(3);

    expect(await getTaskSubtasks(db, "sub-3")).toEqual([]);
    expect(await countTaskSubtasks(db, "sub-3")).toBe(0);
  });

  it("getSubtaskProgress and getProjectSubtaskStats count final-column active and archived subtasks as done", async () => {
    await db.projects.add(
      makeProject({ id: "project-2", name: "Other", slug: "OT", position: 1 }),
    );
    await db.columns.add(
      makeColumn({
        id: "column-p2-final",
        projectId: "project-2",
        name: "Done",
        slug: columnSlug("done"),
        isFinal: true,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "task-3",
        title: "Standalone task",
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-open",
        parentId: "task-1",
        columnId: "column-2",
        status: columnSlug("in-progress"),
        number: 4,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-done-active",
        parentId: "task-1",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 5,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-done-archived",
        parentId: "task-1",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 6,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-p2-open",
        parentId: "task-2",
        columnId: "column-1",
        status: columnSlug("backlog"),
        number: 7,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "foreign-parent",
        projectId: "project-2",
        columnId: "column-p2-final",
        status: columnSlug("done"),
        number: 1,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "foreign-child",
        projectId: "project-2",
        columnId: "column-p2-final",
        status: columnSlug("done"),
        parentId: "foreign-parent",
        number: 2,
      }),
    );

    expect(await getSubtaskProgress(db, "task-1")).toEqual({
      total: 3,
      done: 2,
      remaining: 1,
    });
    expect(await getSubtaskProgress(db, "task-2")).toEqual({
      total: 1,
      done: 0,
      remaining: 1,
    });
    expect(await getSubtaskProgress(db, "task-3")).toEqual({
      total: 0,
      done: 0,
      remaining: 0,
    });

    const stats = await getProjectSubtaskStats(db, "project-1");
    expect([...stats.keys()].sort()).toEqual(["task-1", "task-2"]);
    expect(stats.get("task-1")).toEqual({ total: 3, done: 2, remaining: 1 });
    expect(stats.get("task-2")).toEqual({ total: 1, done: 0, remaining: 1 });
  });

  it("getProjectParentSummaries builds a lookup map of all referenced parents including archived ones", async () => {
    await db.projects.add(
      makeProject({ id: "project-2", name: "Other", slug: "OT", position: 1 }),
    );
    await db.tasks.add(
      makeTask({
        id: "foreign-parent",
        projectId: "project-2",
        columnId: "column-p2",
        number: 1,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "foreign-sub",
        projectId: "project-2",
        columnId: "column-p2",
        parentId: "foreign-parent",
        number: 2,
      }),
    );

    expect((await getProjectParentSummaries(db, "project-1")).size).toBe(0);

    await db.tasks.add(
      makeTask({
        id: "archived-parent",
        columnId: "column-3",
        status: columnSlug("done"),
        title: "Archived parent",
        number: 3,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "active-parent-archived-child",
        title: "Active parent with archived child",
        number: 4,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-1",
        parentId: "task-1",
        number: 5,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-2",
        parentId: "archived-parent",
        number: 6,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-3-archived",
        parentId: "active-parent-archived-child",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 7,
        archivedAt: TEST_NOW,
      }),
    );

    const summaries = await getProjectParentSummaries(db, "project-1");
    expect([...summaries.keys()].sort()).toEqual([
      "active-parent-archived-child",
      "archived-parent",
      "task-1",
    ]);
    expect(summaries.get("task-1")).toEqual({
      id: "task-1",
      number: 1,
      title: "Test task",
      archived: false,
    });
    expect(summaries.get("archived-parent")).toEqual({
      id: "archived-parent",
      number: 3,
      title: "Archived parent",
      archived: true,
    });
    expect(summaries.get("active-parent-archived-child")).toEqual({
      id: "active-parent-archived-child",
      number: 4,
      title: "Active parent with archived child",
      archived: false,
    });

    const hierarchy = await getProjectTaskHierarchy(db, "project-1");
    expect(hierarchy.parentSummaries).toEqual(summaries);
    expect([...hierarchy.subtaskStats.keys()].sort()).toEqual([
      "active-parent-archived-child",
      "archived-parent",
      "task-1",
    ]);
    expect(hierarchy.subtaskStats.get("task-1")).toEqual({
      total: 1,
      done: 0,
      remaining: 1,
    });
    expect(hierarchy.subtaskStats.get("archived-parent")).toEqual({
      total: 1,
      done: 0,
      remaining: 1,
    });
    expect(hierarchy.subtaskStats.get("active-parent-archived-child")).toEqual({
      total: 1,
      done: 1,
      remaining: 0,
    });
  });

  it("getEligibleParentCandidates and getEligibleSubtaskCandidates filter project, archive, depth, and self sorted by number", async () => {
    await db.projects.add(
      makeProject({ id: "project-2", name: "Other", slug: "OT", position: 1 }),
    );
    await db.tasks.add(
      makeTask({
        id: "foreign-standalone",
        projectId: "project-2",
        columnId: "column-p2",
        number: 1,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "standalone-5",
        title: "Standalone five",
        number: 5,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "parent-with-active",
        title: "Parent four",
        number: 4,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "parent-with-archived-only",
        title: "Parent six",
        number: 6,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-active",
        parentId: "parent-with-active",
        number: 7,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-archived",
        parentId: "parent-with-archived-only",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 8,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "archived-standalone",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 9,
        archivedAt: TEST_NOW,
      }),
    );

    const parentCandidates = await getEligibleParentCandidates(
      db,
      "project-1",
      "task-2",
    );
    expect(parentCandidates.map((task) => task.id)).toEqual([
      "task-1",
      "parent-with-active",
      "standalone-5",
      "parent-with-archived-only",
    ]);

    const subtaskCandidates = await getEligibleSubtaskCandidates(
      db,
      "project-1",
      "task-1",
    );
    expect(subtaskCandidates.map((task) => task.id)).toEqual([
      "task-2",
      "standalone-5",
    ]);
  });

  it("getEligibleParentCandidates returns [] for archived tasks or tasks with subtasks", async () => {
    await db.tasks.add(
      makeTask({
        id: "parent-with-active",
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "parent-with-archived",
        number: 4,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-active",
        parentId: "parent-with-active",
        number: 5,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-archived",
        parentId: "parent-with-archived",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 6,
        archivedAt: TEST_NOW,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "archived-task",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 7,
        archivedAt: TEST_NOW,
      }),
    );

    expect(
      await getEligibleParentCandidates(db, "project-1", "archived-task"),
    ).toEqual([]);
    expect(
      await getEligibleParentCandidates(db, "project-1", "sub-archived"),
    ).toEqual([]);
    expect(
      await getEligibleParentCandidates(db, "project-1", "parent-with-active"),
    ).toEqual([]);
    expect(
      await getEligibleParentCandidates(
        db,
        "project-1",
        "parent-with-archived",
      ),
    ).toEqual([]);

    // Active subtasks and standalone tasks still receive eligible top-level parents.
    const forSubtask = await getEligibleParentCandidates(
      db,
      "project-1",
      "sub-active",
    );
    expect(forSubtask.map((task) => task.id)).toEqual([
      "task-1",
      "task-2",
      "parent-with-active",
      "parent-with-archived",
    ]);
  });
});

describe("parent completion blocking", () => {
  let db: NanoboardDB;

  beforeEach(async () => {
    db = createTestDb();
    await seedTestDb(db, buildTestContents());
  });

  afterEach(async () => {
    vi.useRealTimers();
    await db.close();
  });

  it("moveTaskToColumn blocks non-final to final when enabled and incomplete subtasks remain, leaving state untouched", async () => {
    await db.projects.update("project-1", {
      blockParentCompletion: true,
      lastTaskNumber: 4,
    });
    await db.tasks.add(
      makeTask({
        id: "sub-1",
        parentId: "task-1",
        columnId: "column-1",
        status: columnSlug("backlog"),
        number: 3,
      }),
    );
    await db.tasks.add(
      makeTask({
        id: "sub-2",
        parentId: "task-1",
        columnId: "column-2",
        status: columnSlug("in-progress"),
        number: 4,
      }),
    );

    const beforeParent = await getTask(db, "task-1");

    await expect(
      moveTaskToColumn(db, "task-1", columnSlug("done")),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ParentCompletionBlockedError &&
        error.remainingSubtasks === 2,
    );

    expect(await getTask(db, "task-1")).toEqual(beforeParent);
  });

  it("moveTaskToColumn permits completion when blocking is off, subtasks are final (active or archived), or detached/deleted", async () => {
    // 1. Blocking disabled (absent or false): allowed even with incomplete subtask.
    await db.tasks.add(
      makeTask({
        id: "sub-open",
        parentId: "task-1",
        columnId: "column-1",
        status: columnSlug("backlog"),
        number: 3,
      }),
    );
    await moveTaskToColumn(db, "task-1", columnSlug("done"));
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");

    // Reset task-1 back to backlog and enable blocking.
    await moveTaskToColumn(db, "task-1", columnSlug("backlog"));
    await db.projects.update("project-1", {
      blockParentCompletion: true,
      lastTaskNumber: 4,
    });
    await db.tasks.add(
      makeTask({
        id: "sub-archived-done",
        parentId: "task-1",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 4,
        archivedAt: TEST_NOW,
      }),
    );

    // Still blocked by sub-open (sub-archived-done counts as done).
    await expect(
      moveTaskToColumn(db, "task-1", columnSlug("done")),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ParentCompletionBlockedError &&
        error.remainingSubtasks === 1,
    );

    // Non-final -> non-final move on parent stays allowed while blocked.
    await moveTaskToColumn(db, "task-1", columnSlug("in-progress"));
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-2");

    // Moving sub-open to final column unblocks parent.
    await moveTaskToColumn(db, "sub-open", columnSlug("done"));
    await moveTaskToColumn(db, "task-1", columnSlug("done"));
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");

    // Unblocking via detaching or deleting an incomplete subtask.
    await moveTaskToColumn(db, "task-1", columnSlug("backlog"));
    await moveTaskToColumn(db, "sub-open", columnSlug("backlog"));
    await setTaskParent(db, "sub-open", null);
    await moveTaskToColumn(db, "task-1", columnSlug("done"));
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");

    await moveTaskToColumn(db, "task-1", columnSlug("backlog"));
    const tempSubId = await createTask(db, {
      projectId: "project-1",
      columnId: "column-1",
      parentId: "task-1",
      title: "Temporary subtask",
    });
    await expect(
      moveTaskToColumn(db, "task-1", columnSlug("done")),
    ).rejects.toBeInstanceOf(ParentCompletionBlockedError);
    await deleteTask(db, tempSubId);
    await moveTaskToColumn(db, "task-1", columnSlug("done"));
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");
  });

  it("moveTaskToColumn allows standalone tasks and subtasks to complete when blocking is enabled", async () => {
    await db.projects.update("project-1", {
      blockParentCompletion: true,
      lastTaskNumber: 4,
    });
    const subId = await createTask(db, {
      projectId: "project-1",
      columnId: "column-1",
      parentId: "task-1",
      title: "Completable subtask",
    });

    await moveTaskToColumn(db, "task-2", columnSlug("done"));
    await moveTaskToColumn(db, subId, columnSlug("done"));
    expect((await getTask(db, "task-2"))?.columnId).toBe("column-3");
    expect((await getTask(db, subId))?.columnId).toBe("column-3");
  });

  it("reorderTasks blocks parent completion atomically with zero partial writes across the batch", async () => {
    await db.projects.update("project-1", {
      blockParentCompletion: true,
      lastTaskNumber: 3,
    });
    await db.tasks.add(
      makeTask({
        id: "sub-open",
        parentId: "task-1",
        columnId: "column-1",
        status: columnSlug("backlog"),
        number: 3,
        position: 1,
      }),
    );

    const beforeTask1 = await getTask(db, "task-1");
    const beforeTask2 = await getTask(db, "task-2");
    const beforeSub = await getTask(db, "sub-open");

    await expect(
      reorderTasks(db, "project-1", [
        { id: "task-2", position: 0, status: columnSlug("done") },
        { id: "sub-open", position: 5 },
        { id: "task-1", position: 1, status: columnSlug("done") },
      ]),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ParentCompletionBlockedError &&
        error.remainingSubtasks === 1,
    );

    expect(await getTask(db, "task-1")).toEqual(beforeTask1);
    expect(await getTask(db, "task-2")).toEqual(beforeTask2);
    expect(await getTask(db, "sub-open")).toEqual(beforeSub);
  });

  it("reorderTasks permits completion when blocking is off or all subtasks are final", async () => {
    await db.tasks.add(
      makeTask({
        id: "sub-1",
        parentId: "task-1",
        columnId: "column-1",
        status: columnSlug("backlog"),
        number: 3,
      }),
    );
    await db.projects.update("project-1", { lastTaskNumber: 3 });

    // Blocking off: reorder into final column succeeds.
    await reorderTasks(db, "project-1", [
      { id: "task-1", position: 0, status: columnSlug("done") },
    ]);
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");

    // Reset parent, enable blocking, move subtask to final, then complete parent via reorderTasks.
    await moveTaskToColumn(db, "task-1", columnSlug("backlog"));
    await db.projects.update("project-1", { blockParentCompletion: true });
    await moveTaskToColumn(db, "sub-1", columnSlug("done"));

    await reorderTasks(db, "project-1", [
      { id: "task-1", position: 1, status: columnSlug("done") },
    ]);
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");
  });

  it("reorderTasks evaluates pending subtask column transitions in the same batch", async () => {
    await db.projects.update("project-1", {
      blockParentCompletion: true,
      lastTaskNumber: 3,
    });
    await db.tasks.add(
      makeTask({
        id: "sub-1",
        parentId: "task-1",
        columnId: "column-3",
        status: columnSlug("done"),
        number: 3,
        position: 0,
      }),
    );

    // (a) Moving a final subtask back to non-final while moving its parent to
    // final in the same batch must block with zero partial writes.
    const beforeTask1 = await getTask(db, "task-1");
    const beforeSub = await getTask(db, "sub-1");
    await expect(
      reorderTasks(db, "project-1", [
        { id: "sub-1", position: 1, status: columnSlug("backlog") },
        { id: "task-1", position: 0, status: columnSlug("done") },
      ]),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ParentCompletionBlockedError &&
        error.remainingSubtasks === 1,
    );
    expect(await getTask(db, "task-1")).toEqual(beforeTask1);
    expect(await getTask(db, "sub-1")).toEqual(beforeSub);

    // (b) Completing the last incomplete subtask and moving its parent to final
    // in the same batch must succeed atomically.
    await moveTaskToColumn(db, "sub-1", columnSlug("backlog"));
    await reorderTasks(db, "project-1", [
      { id: "sub-1", position: 0, status: columnSlug("done") },
      { id: "task-1", position: 1, status: columnSlug("done") },
    ]);
    expect((await getTask(db, "sub-1"))?.columnId).toBe("column-3");
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");
  });

  it("is transition-only: allows reordering within or across final columns and reopening/adding subtasks under an already-final parent", async () => {
    await db.columns.add(
      makeColumn({
        id: "column-4-final",
        projectId: "project-1",
        name: "Released",
        slug: columnSlug("released"),
        position: 3,
        isFinal: true,
      }),
    );
    await db.projects.update("project-1", { blockParentCompletion: true });

    // Parent enters final column while it has no incomplete subtasks.
    await moveTaskToColumn(db, "task-1", columnSlug("done"));
    const subId = await createTask(db, {
      projectId: "project-1",
      columnId: "column-3",
      parentId: "task-1",
      title: "Done subtask",
    });

    // Reopening the subtask and adding a new unfinished subtask succeeds without moving the parent.
    await moveTaskToColumn(db, subId, columnSlug("in-progress"));
    const newSubId = await createTask(db, {
      projectId: "project-1",
      columnId: "column-1",
      parentId: "task-1",
      title: "Follow-up subtask",
    });
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-3");
    expect((await getTask(db, subId))?.columnId).toBe("column-2");
    expect((await getTask(db, newSubId))?.columnId).toBe("column-1");

    // Reordering inside the same final column and moving to another final column stay permitted.
    await reorderTasks(db, "project-1", [
      { id: "task-1", position: 2, status: columnSlug("done") },
    ]);
    expect((await getTask(db, "task-1"))?.position).toBe(2);

    await reorderTasks(db, "project-1", [{ id: "task-1", position: 0 }]);
    expect((await getTask(db, "task-1"))?.position).toBe(0);

    await moveTaskToColumn(db, "task-1", columnSlug("released"));
    expect((await getTask(db, "task-1"))?.columnId).toBe("column-4-final");
  });
});
