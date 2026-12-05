import { describe, expect, it } from "vitest";
import {
  AUTO_SCROLL_MAX_SPEED_PX_PER_SEC,
  AUTO_SCROLL_MIN_SPEED_PX_PER_SEC,
  DAY_WIDTH,
  INITIAL_RANGE_BUFFER_DAYS,
  MIN_WINDOW_DAYS,
  RANGE_EXTEND_CHUNK_DAYS,
  buildTimeline,
  canDragAdvanceInDirection,
  clampDragDayDelta,
  computeAutoScrollVelocity,
  computeDragDayDelta,
  computeEdgeZonePx,
  computeScrollLeftForBar,
  createInitialTimelineRangeBounds,
  extendTimelineRangeBounds,
  type TimelineTaskInput,
} from "./timeline-model";

const anchor = new Date(2026, 9, 19); // Monday, Oct 19 2026
// Minimum window: [anchor - 13 days, anchor + 14 days] so the anchor is
// always inside and the window is 28 days wide.
const WINDOW_START = new Date(2026, 9, 6);
const WINDOW_END = new Date(2026, 10, 2);

function task(
  id: string,
  startDate: string | undefined,
  dueDate: string | undefined,
  position = 0,
): TimelineTaskInput {
  return { id, startDate, dueDate, position };
}

describe("buildTimeline range", () => {
  it("falls back to a minimum window centred on the anchor when there are no tasks", () => {
    const model = buildTimeline([], anchor);

    expect(model.days).toHaveLength(MIN_WINDOW_DAYS);
    expect(model.days[0].date).toEqual(WINDOW_START);
    expect(model.days.at(-1)?.date).toEqual(WINDOW_END);
    expect(model.days[13].isToday).toBe(true);
    expect(model.days.filter((day) => day.isToday)).toHaveLength(1);
    expect(model.chartWidth).toBe(MIN_WINDOW_DAYS * DAY_WIDTH);
    expect(model.rows).toHaveLength(0);
    expect(model.undatedCount).toBe(0);
  });

  it("keeps the minimum window when every task fits inside it", () => {
    const model = buildTimeline(
      [task("a", "2026-10-10", "2026-10-15")],
      anchor,
    );

    expect(model.days[0].date).toEqual(WINDOW_START);
    expect(model.days.at(-1)?.date).toEqual(WINDOW_END);
    expect(model.days.some((day) => day.isToday)).toBe(true);
  });

  it("expands the range to the union of scheduled spans when they exceed the window", () => {
    const model = buildTimeline(
      [
        task("early", "2026-08-03", "2026-08-20"),
        task("late", "2026-12-07", "2026-12-31"),
      ],
      anchor,
    );

    expect(model.days[0].date).toEqual(new Date(2026, 7, 3));
    expect(model.days.at(-1)?.date).toEqual(new Date(2026, 11, 31));
  });

  it("expands asymmetrically: only the side the union reaches past grows", () => {
    const model = buildTimeline(
      [task("early", "2026-09-01", "2026-10-25")],
      anchor,
    );

    expect(model.days[0].date).toEqual(new Date(2026, 8, 1));
    expect(model.days.at(-1)?.date).toEqual(WINDOW_END);
  });
});

describe("buildTimeline spans and ordering", () => {
  it("renders single-dated tasks as one-day bars on their known date", () => {
    const onlyDue = buildTimeline([task("d", undefined, "2026-10-22")], anchor);
    const onlyStart = buildTimeline(
      [task("s", "2026-10-22", undefined)],
      anchor,
    );

    expect(onlyDue.rows[0].task.chartStart).toEqual(new Date(2026, 9, 22));
    expect(onlyDue.rows[0].task.chartEnd).toEqual(new Date(2026, 9, 22));
    expect(onlyDue.rows[0].width).toBe(DAY_WIDTH);
    expect(onlyStart.rows[0].task.chartStart).toEqual(new Date(2026, 9, 22));
    expect(onlyStart.rows[0].width).toBe(DAY_WIDTH);
  });

  it("swaps inverted start/due dates instead of rendering backwards", () => {
    const model = buildTimeline(
      [task("inverted", "2026-10-25", "2026-10-12")],
      anchor,
    );

    expect(model.rows[0].task.chartStart).toEqual(new Date(2026, 9, 12));
    expect(model.rows[0].task.chartEnd).toEqual(new Date(2026, 9, 25));
  });

  it("orders rows by (start, due, position)", () => {
    const model = buildTimeline(
      [
        task("c", "2026-10-20", "2026-10-28", 0),
        task("a", "2026-10-06", "2026-10-09", 5),
        task("b1", "2026-10-20", "2026-10-22", 3),
        task("b2", "2026-10-20", "2026-10-22", 1),
      ],
      anchor,
    );

    expect(model.rows.map((row) => row.task.id)).toEqual([
      "a",
      "b2",
      "b1",
      "c",
    ]);
  });

  it("orders single-dated tasks by their known date", () => {
    const model = buildTimeline(
      [
        task("late", undefined, "2026-10-30"),
        task("early", undefined, "2026-10-08"),
      ],
      anchor,
    );

    expect(model.rows.map((row) => row.task.id)).toEqual(["early", "late"]);
  });

  it("excludes undated tasks from rows and counts them", () => {
    const model = buildTimeline(
      [
        task("dated", "2026-10-10", "2026-10-12"),
        task("undated-a", undefined, undefined),
        task("undated-b", undefined, undefined),
      ],
      anchor,
    );

    expect(model.rows.map((row) => row.task.id)).toEqual(["dated"]);
    expect(model.undatedCount).toBe(2);
  });
});

describe("buildTimeline columns", () => {
  it("flags weekend columns and leaves weekdays unflagged", () => {
    const model = buildTimeline([], anchor);
    const byDate = new Map(model.days.map((day) => [day.date.getDate(), day]));

    // October 2026: Saturdays fall on 3, 10, 17, 24, 31.
    expect(byDate.get(17)?.isWeekend).toBe(true);
    expect(byDate.get(24)?.isWeekend).toBe(true);
    expect(byDate.get(19)?.isWeekend).toBe(false);
  });

  it("splits the header into month segments with correct day spans", () => {
    const model = buildTimeline(
      [task("long", "2026-09-20", "2026-10-20")],
      anchor,
    );

    expect(
      model.months.map((month) => ({
        key: month.key,
        startIndex: month.startIndex,
        dayCount: month.dayCount,
      })),
    ).toEqual([
      { key: "2026-09", startIndex: 0, dayCount: 11 },
      { key: "2026-10", startIndex: 11, dayCount: 31 },
      { key: "2026-11", startIndex: 42, dayCount: 2 },
    ]);
  });

  it("marks the first day of each month segment at the clamped range edge", () => {
    const model = buildTimeline(
      [task("mid", "2026-10-10", "2026-11-15")],
      anchor,
    );

    const november = model.months.find((month) => month.key === "2026-11");
    expect(november?.startIndex).toBe(
      model.days.findIndex(
        (day) => day.date.getMonth() === 10 && day.date.getDate() === 1,
      ),
    );
  });
});

describe("buildTimeline geometry", () => {
  it("positions a multi-day bar from its span", () => {
    const model = buildTimeline(
      [task("span", "2026-10-12", "2026-10-14")],
      anchor,
    );
    const rangeStart = model.days[0].date;
    const expectedLeft =
      Math.round(
        (new Date(2026, 9, 12).getTime() - rangeStart.getTime()) / 86_400_000,
      ) * DAY_WIDTH;

    expect(model.rows[0].left).toBe(expectedLeft);
    expect(model.rows[0].width).toBe(3 * DAY_WIDTH);
  });
});

describe("clampDragDayDelta", () => {
  it("returns the delta unchanged for move drags", () => {
    expect(clampDragDayDelta("move", 5, 3)).toBe(3);
    expect(clampDragDayDelta("move", 5, -12)).toBe(-12);
    expect(clampDragDayDelta("move", 1, 7)).toBe(7);
  });

  it("clamps resize-start drags so the left edge never passes the right edge", () => {
    expect(clampDragDayDelta("resize-start", 5, 99)).toBe(4);
    expect(clampDragDayDelta("resize-start", 5, 4)).toBe(4);
    expect(clampDragDayDelta("resize-start", 5, 2)).toBe(2);
    expect(clampDragDayDelta("resize-start", 5, -99)).toBe(-99);
  });

  it("clamps resize-end drags so the right edge never passes the left edge", () => {
    expect(clampDragDayDelta("resize-end", 5, -99)).toBe(-4);
    expect(clampDragDayDelta("resize-end", 5, -4)).toBe(-4);
    expect(clampDragDayDelta("resize-end", 5, -2)).toBe(-2);
    expect(clampDragDayDelta("resize-end", 5, 99)).toBe(99);
  });

  it("pins both edges of a one-day bar for resize drags", () => {
    expect(clampDragDayDelta("resize-start", 1, 3)).toBe(0);
    expect(clampDragDayDelta("resize-start", 1, -3)).toBe(-3);
    expect(clampDragDayDelta("resize-end", 1, -3)).toBe(0);
    expect(clampDragDayDelta("resize-end", 1, 3)).toBe(3);
  });
});

describe("buildTimeline range bounds and expansion", () => {
  it("expands the axis when bounds extend beyond tasks and the minimum window", () => {
    const bounds = createInitialTimelineRangeBounds(anchor);
    const model = buildTimeline(
      [task("a", "2026-10-18", "2026-10-20")],
      anchor,
      bounds,
    );

    expect(model.days[0].date).toEqual(bounds.minStart);
    expect(model.days.at(-1)?.date).toEqual(bounds.maxEnd);
    expect(model.days).toHaveLength(INITIAL_RANGE_BUFFER_DAYS * 2 + 1);
    expect(model.rows[0].left).toBe(
      (INITIAL_RANGE_BUFFER_DAYS - 1) * DAY_WIDTH,
    );
  });

  it("never shrinks the axis when bounds are narrower than tasks or the window", () => {
    const model = buildTimeline(
      [task("wide", "2026-08-01", "2026-12-31")],
      anchor,
      {
        minStart: new Date(2026, 9, 15),
        maxEnd: new Date(2026, 9, 25),
      },
    );

    expect(model.days[0].date).toEqual(new Date(2026, 7, 1));
    expect(model.days.at(-1)?.date).toEqual(new Date(2026, 11, 31));
  });

  it("extends bounds monotonically on left and right and stays idempotent per edge", () => {
    const initial = createInitialTimelineRangeBounds(anchor);
    const currentStart = initial.minStart!;
    const currentEnd = initial.maxEnd!;

    const extendedLeft = extendTimelineRangeBounds(
      initial,
      currentStart,
      currentEnd,
      "left",
    );
    expect(extendedLeft.minStart).toEqual(
      new Date(
        currentStart.getFullYear(),
        currentStart.getMonth(),
        currentStart.getDate() - RANGE_EXTEND_CHUNK_DAYS,
      ),
    );
    expect(extendedLeft.maxEnd).toEqual(currentEnd);

    // Repeating with the same currentStart is a no-op returning the same reference.
    expect(
      extendTimelineRangeBounds(extendedLeft, currentStart, currentEnd, "left"),
    ).toBe(extendedLeft);

    const extendedRight = extendTimelineRangeBounds(
      extendedLeft,
      extendedLeft.minStart!,
      currentEnd,
      "right",
    );
    expect(extendedRight.maxEnd).toEqual(
      new Date(
        currentEnd.getFullYear(),
        currentEnd.getMonth(),
        currentEnd.getDate() + RANGE_EXTEND_CHUNK_DAYS,
      ),
    );
    expect(
      extendTimelineRangeBounds(
        extendedRight,
        extendedLeft.minStart!,
        currentEnd,
        "right",
      ),
    ).toBe(extendedRight);
  });
});

describe("computeDragDayDelta and auto-scroll helpers", () => {
  it("combines pointer travel with horizontal container scroll travel", () => {
    // Pointer dragged +2 days to the edge, then viewport auto-scrolled +10 days.
    expect(computeDragDayDelta("move", 3, 2 * DAY_WIDTH, 10 * DAY_WIDTH)).toBe(
      12,
    );
    // Dragged left into the sidebar while viewport scrolled -15 days.
    expect(
      computeDragDayDelta("move", 3, -1 * DAY_WIDTH, -15 * DAY_WIDTH),
    ).toBe(-16);
    // Clamps resize-end even when scroll delta pushes past the start edge.
    expect(
      computeDragDayDelta("resize-end", 4, -2 * DAY_WIDTH, -10 * DAY_WIDTH),
    ).toBe(-3);
  });

  it("detects when resize drags hit their minimum span so auto-scroll stops", () => {
    expect(canDragAdvanceInDirection("move", 1, -50, "left")).toBe(true);
    expect(canDragAdvanceInDirection("move", 1, 50, "right")).toBe(true);

    expect(canDragAdvanceInDirection("resize-start", 4, 2, "right")).toBe(true);
    expect(canDragAdvanceInDirection("resize-start", 4, 3, "right")).toBe(
      false,
    );
    expect(canDragAdvanceInDirection("resize-start", 4, 3, "left")).toBe(true);

    expect(canDragAdvanceInDirection("resize-end", 4, -2, "left")).toBe(true);
    expect(canDragAdvanceInDirection("resize-end", 4, -3, "left")).toBe(false);
    expect(canDragAdvanceInDirection("resize-end", 4, -3, "right")).toBe(true);
    expect(canDragAdvanceInDirection("resize-end", 1, 0, "left")).toBe(false);
  });

  it("computes non-overlapping edge zones across narrow and wide viewports", () => {
    expect(computeEdgeZonePx(0)).toBe(0);
    expect(computeEdgeZonePx(-20)).toBe(0);

    const narrow = computeEdgeZonePx(80);
    expect(narrow).toBeGreaterThan(0);
    expect(narrow * 2).toBeLessThan(80);

    const desktop = computeEdgeZonePx(1200);
    expect(desktop).toBe(96);
  });

  it("computes smooth directional auto-scroll velocity near and past chart edges", () => {
    const width = 1000;
    const edge = computeEdgeZonePx(width);

    // Dead zone in the center.
    expect(
      computeAutoScrollVelocity({
        pointerX: width / 2,
        visibleChartWidth: width,
        allowLeft: true,
        allowRight: true,
      }),
    ).toBe(0);

    // Entering right edge ramps smoothly up to max speed at/beyond the border.
    const rightShallow = computeAutoScrollVelocity({
      pointerX: width - edge + 1,
      visibleChartWidth: width,
      allowLeft: true,
      allowRight: true,
    });
    const rightMid = computeAutoScrollVelocity({
      pointerX: width - edge / 2,
      visibleChartWidth: width,
      allowLeft: true,
      allowRight: true,
    });
    const rightPast = computeAutoScrollVelocity({
      pointerX: width + 40,
      visibleChartWidth: width,
      allowLeft: true,
      allowRight: true,
    });
    expect(rightShallow).toBeGreaterThanOrEqual(
      AUTO_SCROLL_MIN_SPEED_PX_PER_SEC,
    );
    expect(rightMid).toBeGreaterThan(rightShallow);
    expect(rightPast).toBe(AUTO_SCROLL_MAX_SPEED_PX_PER_SEC);

    // Entering left edge ramps smoothly to -max speed over the sidebar.
    const leftShallow = computeAutoScrollVelocity({
      pointerX: edge - 1,
      visibleChartWidth: width,
      allowLeft: true,
      allowRight: true,
    });
    const leftPast = computeAutoScrollVelocity({
      pointerX: -50,
      visibleChartWidth: width,
      allowLeft: true,
      allowRight: true,
    });
    expect(leftShallow).toBeLessThanOrEqual(-AUTO_SCROLL_MIN_SPEED_PX_PER_SEC);
    expect(leftPast).toBe(-AUTO_SCROLL_MAX_SPEED_PX_PER_SEC);

    // Respects directional arming / clamp flags.
    expect(
      computeAutoScrollVelocity({
        pointerX: -50,
        visibleChartWidth: width,
        allowLeft: false,
        allowRight: true,
      }),
    ).toBe(0);
    expect(
      computeAutoScrollVelocity({
        pointerX: width + 50,
        visibleChartWidth: width,
        allowLeft: true,
        allowRight: false,
      }),
    ).toBe(0);
  });

  it("centres bars that fit the viewport and left-aligns wide bars with padding", () => {
    // 3-day bar (120px) at left=2000 in a 1000px chart -> centred at 2060 - 500 = 1560.
    expect(computeScrollLeftForBar(2000, 3 * DAY_WIDTH, 1000)).toBe(1560);
    // Bar near the left axis edge clamps to 0.
    expect(computeScrollLeftForBar(40, DAY_WIDTH, 1000)).toBe(0);
    // Wide bar (>= visibleChartWidth - 2 days) aligns to start minus one day.
    expect(computeScrollLeftForBar(2000, 30 * DAY_WIDTH, 1000)).toBe(
      2000 - DAY_WIDTH,
    );
    expect(computeScrollLeftForBar(0, 30 * DAY_WIDTH, 1000)).toBe(0);
    // Zero-width viewport falls back to barLeft.
    expect(computeScrollLeftForBar(500, 120, 0)).toBe(500);
  });
});
