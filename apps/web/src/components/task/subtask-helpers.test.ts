import { describe, expect, it } from "vitest";
import { columnSlug, type Column, type Task } from "@/lib/db/schema";
import {
  filterCandidateTasks,
  resolveSubtaskDefaultColumn,
} from "./subtask-helpers";

function makeColumn(
  id: string,
  slug: string,
  position: number,
  isFinal: boolean,
): Column {
  return {
    id,
    projectId: "proj-1",
    name: slug,
    slug: columnSlug(slug),
    position,
    isFinal,
    createdAt: 0,
    updatedAt: 0,
  };
}

describe("resolveSubtaskDefaultColumn", () => {
  it("prefers the to-do column when present", () => {
    const columns = [
      makeColumn("c1", "backlog", 0, false),
      makeColumn("c2", "to-do", 1, false),
      makeColumn("c3", "done", 2, true),
    ];

    expect(resolveSubtaskDefaultColumn(columns)?.id).toBe("c2");
  });

  it("falls back to the first non-final column when to-do is absent", () => {
    const columns = [
      makeColumn("c1", "done", 0, true),
      makeColumn("c2", "triage", 1, false),
      makeColumn("c3", "in-progress", 2, false),
    ];

    expect(resolveSubtaskDefaultColumn(columns)?.id).toBe("c2");
  });

  it("falls back to the first column when every column is final", () => {
    const columns = [
      makeColumn("c1", "done", 0, true),
      makeColumn("c2", "archived", 1, true),
    ];

    expect(resolveSubtaskDefaultColumn(columns)?.id).toBe("c1");
  });

  it("returns undefined when columns is empty", () => {
    expect(resolveSubtaskDefaultColumn([])).toBeUndefined();
  });
});

function makeTask(id: string, number: number, title: string): Task {
  return {
    id,
    projectId: "proj-1",
    columnId: "c1",
    status: columnSlug("to-do"),
    title,
    description: "",
    position: number,
    number,
    priority: "no-priority",
    createdAt: 0,
    updatedAt: 0,
  };
}

describe("filterCandidateTasks", () => {
  const candidates = [
    makeTask("t1", 1, "Design login flow"),
    makeTask("t2", 2, "Build API client"),
    makeTask("t3", 12, "Write docs"),
  ];

  it("returns all candidates when query is empty or whitespace", () => {
    expect(filterCandidateTasks(candidates, "nb", "")).toEqual(candidates);
    expect(filterCandidateTasks(candidates, "nb", "   ")).toEqual(candidates);
  });

  it("matches by task key case-insensitively", () => {
    expect(
      filterCandidateTasks(candidates, "nb", "nb-12").map((x) => x.id),
    ).toEqual(["t3"]);
    expect(
      filterCandidateTasks(candidates, "NB", "NB-1").map((x) => x.id),
    ).toEqual(["t1", "t3"]);
  });

  it("matches by title case-insensitively after trimming", () => {
    expect(
      filterCandidateTasks(candidates, "nb", "  CLIENT ").map((x) => x.id),
    ).toEqual(["t2"]);
  });

  it("returns an empty array when nothing matches", () => {
    expect(filterCandidateTasks(candidates, "nb", "nonexistent")).toEqual([]);
  });
});
