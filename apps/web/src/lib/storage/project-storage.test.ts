import { describe, expect, it } from "vitest";
import { createMemoryStorage } from "../db/test-db";
import {
  boardFiltersStorageKey,
  clearAllProjectStorage,
  clearProjectStorage,
} from "./project-storage";

describe("clearProjectStorage & clearAllProjectStorage", () => {
  it("removes only the deleted project's key", () => {
    const keyA = boardFiltersStorageKey("proj-a");
    const keyB = boardFiltersStorageKey("proj-b");
    const storage = createMemoryStorage({
      [keyA]: JSON.stringify({ labels: ["1"] }),
      [keyB]: JSON.stringify({ labels: ["2"] }),
      "tallyfox-theme": "dark",
    });

    clearProjectStorage("proj-a", storage);

    expect(storage.entries.has(keyA)).toBe(false);
    expect(storage.entries.has(keyB)).toBe(true);
    expect(storage.entries.has("tallyfox-theme")).toBe(true);
  });

  it("sweeps all board-filter keys while leaving unrelated keys intact", () => {
    const keyA = boardFiltersStorageKey("proj-a");
    const keyB = boardFiltersStorageKey("proj-b");
    const storage = createMemoryStorage({
      [keyA]: JSON.stringify({ labels: ["1"] }),
      "tallyfox-theme": "dark",
      [keyB]: JSON.stringify({ priority: ["urgent"] }),
      "tallyfox-backup-status": "{}",
    });

    clearAllProjectStorage(storage);

    expect(storage.entries.has(keyA)).toBe(false);
    expect(storage.entries.has(keyB)).toBe(false);
    expect(storage.entries.get("tallyfox-theme")).toBe("dark");
    expect(storage.entries.get("tallyfox-backup-status")).toBe("{}");
  });
});
