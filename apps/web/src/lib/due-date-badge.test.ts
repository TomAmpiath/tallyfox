import { it, expect, vi } from "vitest";
import { getDueDateStatus } from "./due-date-status";
import type { DueDateString } from "./db/schema";

it("changes overdue and three-day badges at local midnight", () => {
  vi.useFakeTimers();
  try {
    for (const hour of [0, 23]) {
      vi.setSystemTime(new Date(2026, 11, 30, hour, 1));
      expect(getDueDateStatus("2026-12-29" as DueDateString)).toBe("overdue");
      expect(getDueDateStatus("2027-01-02" as DueDateString)).toBe("due-soon");
      expect(getDueDateStatus("2027-01-03" as DueDateString)).toBe(
        "far-future",
      );
    }
  } finally {
    vi.useRealTimers();
  }
});
