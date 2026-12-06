import { describe, expect, it } from "vitest";
import { resolveParentKey } from "./task-key";

describe("resolveParentKey", () => {
  const summaries = new Map<string, { number: number }>([
    ["parent-1", { number: 12 }],
  ]);

  it("returns undefined when parentId, summaries, or slug is missing", () => {
    expect(resolveParentKey(undefined, summaries, "wr")).toBeUndefined();
    expect(resolveParentKey("parent-1", undefined, "wr")).toBeUndefined();
    expect(resolveParentKey("missing", summaries, "wr")).toBeUndefined();
    expect(resolveParentKey("parent-1", summaries, "")).toBeUndefined();
  });

  it("formats the parent task key using the project slug", () => {
    expect(resolveParentKey("parent-1", summaries, "wr")).toBe("WR-12");
  });
});
