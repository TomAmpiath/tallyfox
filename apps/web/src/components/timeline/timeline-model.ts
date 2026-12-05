import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  isSameDay,
  isWeekend,
  startOfDay,
  subDays,
} from "date-fns";
import type { TaskRescheduleMode } from "@/lib/db/tasks";

/** Fixed logical scale: every day column is this many pixels wide. */
export const DAY_WIDTH = 40;
/** Sidebar and row geometry, shared with the chart component. */
export const ROW_HEIGHT = 44;
export const BAR_HEIGHT = 28;
export const SIDEBAR_WIDTH = 300;
/**
 * The visible axis is never narrower than this, centred so the anchor day
 * always stays on screen even for sparse projects.
 */
export const MIN_WINDOW_DAYS = 28;
/** Days before the anchor included in the minimum window. */
const WINDOW_DAYS_BEFORE_ANCHOR = 13;
/** Initial scrollable runway rendered on each side of the anchor day. */
export const INITIAL_RANGE_BUFFER_DAYS = 60;
/** Days prepended or appended each time scrolling nears an axis edge. */
export const RANGE_EXTEND_CHUNK_DAYS = 60;

/** Horizontal edge auto-scroll tuning during bar drag/resize gestures. */
const AUTO_SCROLL_EDGE_RATIO = 0.15;
const AUTO_SCROLL_MIN_EDGE_PX = 48;
const AUTO_SCROLL_MAX_EDGE_PX = 96;
const AUTO_SCROLL_MAX_EDGE_VIEWPORT_SHARE = 0.35;
export const AUTO_SCROLL_MIN_SPEED_PX_PER_SEC = 180;
export const AUTO_SCROLL_MAX_SPEED_PX_PER_SEC = 680;

export type TimelineRangeBounds = {
  /** Earliest date guaranteed to be included on the axis (`rangeStart <= minStart`). */
  minStart?: Date;
  /** Latest date guaranteed to be included on the axis (`rangeEnd >= maxEnd`). */
  maxEnd?: Date;
};

export type AutoScrollVelocityInput = {
  /** Pointer X relative to the visible chart left edge (`clientX - rect.left - SIDEBAR_WIDTH`). */
  pointerX: number;
  /** Width of the visible chart area (`rect.width - SIDEBAR_WIDTH`). */
  visibleChartWidth: number;
  /** Whether leftward auto-scroll is currently allowed. */
  allowLeft: boolean;
  /** Whether rightward auto-scroll is currently allowed. */
  allowRight: boolean;
};

export type TimelineTaskInput = {
  id: string;
  /** `yyyy-mm-dd` day string; absent when the task has no start date. */
  startDate?: string;
  /** `yyyy-mm-dd` day string; absent when the task has no due date. */
  dueDate?: string;
  position: number;
};

export type TimelineDay = {
  index: number;
  date: Date;
  isWeekend: boolean;
  isToday: boolean;
};

export type TimelineMonth = {
  /** `yyyy-mm` key. */
  key: string;
  /** First of the month, for label formatting. */
  date: Date;
  startIndex: number;
  dayCount: number;
};

export type TimelineRow<TTask extends TimelineTaskInput> = {
  task: TTask & { chartStart: Date; chartEnd: Date };
  startIndex: number;
  spanDays: number;
  /** Pixel offset of the bar's left edge within the chart. */
  left: number;
  /** Pixel width of the bar. */
  width: number;
};

export type TimelineModel<TTask extends TimelineTaskInput> = {
  days: TimelineDay[];
  months: TimelineMonth[];
  rows: TimelineRow<TTask>[];
  /** Width of the chart area in pixels (`days.length * DAY_WIDTH`). */
  chartWidth: number;
  /** Tasks without any date; shown nowhere, only counted. */
  undatedCount: number;
};

export type TimelineDragMode = TaskRescheduleMode;

/** Maps `-0` to `0` so day-quantised deltas never render as negative zero. */
function normalizeNegativeZero(value: number): number {
  return value === 0 ? 0 : value;
}

/**
 * Day snapping for a drag: move keeps the delta, and the dragged edge of a
 * resize may not pass the other edge (a bar never shrinks below one day).
 * `spanDays` is the bar's current inclusive span.
 */
export function clampDragDayDelta(
  mode: TimelineDragMode,
  spanDays: number,
  dayDelta: number,
): number {
  if (mode === "move") return normalizeNegativeZero(dayDelta);
  const maxShrink = Math.max(0, spanDays - 1);
  if (mode === "resize-start") {
    return normalizeNegativeZero(Math.min(dayDelta, maxShrink));
  }
  return normalizeNegativeZero(Math.max(dayDelta, -maxShrink));
}

/**
 * Converts combined pointer and horizontal scroll travel into a clamped
 * whole-day delta so drags stay locked to the cursor while the viewport scrolls.
 */
export function computeDragDayDelta(
  mode: TimelineDragMode,
  spanDays: number,
  pointerDeltaPx: number,
  scrollDeltaPx: number,
): number {
  const raw = Math.round((pointerDeltaPx + scrollDeltaPx) / DAY_WIDTH);
  return clampDragDayDelta(mode, spanDays, raw);
}

/**
 * Returns whether advancing further in `direction` can still change the bar
 * (used to stop auto-scrolling when a resize has hit its one-day minimum).
 */
export function canDragAdvanceInDirection(
  mode: TimelineDragMode,
  spanDays: number,
  rawDeltaDays: number,
  direction: "left" | "right",
): boolean {
  if (mode === "move") return true;
  const maxShrink = Math.max(0, spanDays - 1);
  if (mode === "resize-start") {
    return direction === "left" || rawDeltaDays < maxShrink;
  }
  return direction === "right" || rawDeltaDays > -maxShrink;
}

/** Width of each horizontal auto-scroll edge zone, capped so zones never overlap. */
export function computeEdgeZonePx(visibleChartWidth: number): number {
  if (visibleChartWidth <= 0) return 0;
  const proportional = visibleChartWidth * AUTO_SCROLL_EDGE_RATIO;
  const clamped = Math.min(
    AUTO_SCROLL_MAX_EDGE_PX,
    Math.max(AUTO_SCROLL_MIN_EDGE_PX, proportional),
  );
  return Math.min(
    clamped,
    visibleChartWidth * AUTO_SCROLL_MAX_EDGE_VIEWPORT_SHARE,
  );
}

/**
 * Computes horizontal auto-scroll speed (px/sec, negative left, positive right)
 * for a pointer near or past the visible chart edges.
 */
export function computeAutoScrollVelocity({
  pointerX,
  visibleChartWidth,
  allowLeft,
  allowRight,
}: AutoScrollVelocityInput): number {
  const edgeZonePx = computeEdgeZonePx(visibleChartWidth);
  if (edgeZonePx <= 0) return 0;

  if (allowLeft && pointerX < edgeZonePx) {
    const depth = Math.min(
      1,
      Math.max(0, (edgeZonePx - pointerX) / edgeZonePx),
    );
    const speed =
      AUTO_SCROLL_MIN_SPEED_PX_PER_SEC +
      (AUTO_SCROLL_MAX_SPEED_PX_PER_SEC - AUTO_SCROLL_MIN_SPEED_PX_PER_SEC) *
        depth *
        depth;
    return -speed;
  }

  const rightThreshold = visibleChartWidth - edgeZonePx;
  if (allowRight && pointerX > rightThreshold) {
    const depth = Math.min(
      1,
      Math.max(0, (pointerX - rightThreshold) / edgeZonePx),
    );
    const speed =
      AUTO_SCROLL_MIN_SPEED_PX_PER_SEC +
      (AUTO_SCROLL_MAX_SPEED_PX_PER_SEC - AUTO_SCROLL_MIN_SPEED_PX_PER_SEC) *
        depth *
        depth;
    return speed;
  }

  return 0;
}

/**
 * Computes the target `scrollLeft` to bring a task bar into view: centres bars
 * that fit comfortably in the viewport and left-aligns wide bars with one day
 * of breathing room beside the sticky sidebar.
 */
export function computeScrollLeftForBar(
  barLeft: number,
  barWidth: number,
  visibleChartWidth: number,
): number {
  if (visibleChartWidth <= 0) return Math.max(0, barLeft);
  if (barWidth >= visibleChartWidth - DAY_WIDTH * 2) {
    return Math.max(0, barLeft - DAY_WIDTH);
  }
  const target = barLeft + barWidth / 2 - visibleChartWidth / 2;
  return Math.max(0, target);
}

/** Initial padded bounds around `anchor` so the chart starts scrollable on both sides. */
export function createInitialTimelineRangeBounds(
  anchor: Date = new Date(),
): TimelineRangeBounds {
  const dayAnchor = startOfDay(anchor);
  return {
    minStart: subDays(dayAnchor, INITIAL_RANGE_BUFFER_DAYS),
    maxEnd: addDays(dayAnchor, INITIAL_RANGE_BUFFER_DAYS),
  };
}

/**
 * Monotonically extends `bounds` by one chunk past the current axis edge.
 * Returns the original object when `bounds` already covers the target edge.
 */
export function extendTimelineRangeBounds(
  bounds: TimelineRangeBounds,
  currentStart: Date,
  currentEnd: Date,
  direction: "left" | "right",
  chunkDays: number = RANGE_EXTEND_CHUNK_DAYS,
): TimelineRangeBounds {
  if (direction === "left") {
    const nextMin = subDays(startOfDay(currentStart), chunkDays);
    if (bounds.minStart && bounds.minStart <= nextMin) return bounds;
    return { ...bounds, minStart: nextMin };
  }
  const nextMax = addDays(startOfDay(currentEnd), chunkDays);
  if (bounds.maxEnd && bounds.maxEnd >= nextMax) return bounds;
  return { ...bounds, maxEnd: nextMax };
}

/** Parses a `yyyy-mm-dd` day string as a local date (no UTC shift). */
function parseDay(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

/**
 * Normalises a task's two optional dates to an inclusive local-day span:
 * `start = startDate ?? dueDate`, `end = dueDate ?? startDate`, swapping if
 * the raw strings are inverted. Undated tasks return `null`.
 */
function normalizeTaskSpan(
  task: Pick<TimelineTaskInput, "startDate" | "dueDate">,
): { chartStart: Date; chartEnd: Date } | null {
  const rawStart = task.startDate ? parseDay(task.startDate) : undefined;
  const rawEnd = task.dueDate ? parseDay(task.dueDate) : undefined;
  const first = rawStart ?? rawEnd;
  const last = rawEnd ?? rawStart;
  if (!first || !last) return null;
  if (first <= last) return { chartStart: first, chartEnd: last };
  return { chartStart: last, chartEnd: first };
}

function scheduleTask<TTask extends TimelineTaskInput>(
  task: TTask,
): (TTask & { chartStart: Date; chartEnd: Date }) | null {
  const span = normalizeTaskSpan(task);
  if (!span) return null;
  return { ...task, ...span };
}

/**
 * Builds the full read model for the Timeline: the visible day range (the
 * union of scheduled spans clamped to a minimum window centred on `anchor`,
 * so `anchor` is always inside), the ordered rows with bar geometry, the
 * header day/month payloads, and the count of undated tasks.
 */
export function buildTimeline<TTask extends TimelineTaskInput>(
  tasks: TTask[],
  anchor: Date = new Date(),
  bounds?: TimelineRangeBounds,
): TimelineModel<TTask> {
  const dayAnchor = startOfDay(anchor);
  const windowStart = subDays(dayAnchor, WINDOW_DAYS_BEFORE_ANCHOR);
  const windowEnd = addDays(
    dayAnchor,
    MIN_WINDOW_DAYS - 1 - WINDOW_DAYS_BEFORE_ANCHOR,
  );

  const scheduled: Array<TTask & { chartStart: Date; chartEnd: Date }> = [];
  let undatedCount = 0;
  for (const task of tasks) {
    const row = scheduleTask(task);
    if (row) scheduled.push(row);
    else undatedCount += 1;
  }

  let unionStart: Date | undefined;
  let unionEnd: Date | undefined;
  for (const task of scheduled) {
    if (!unionStart || task.chartStart < unionStart)
      unionStart = task.chartStart;
    if (!unionEnd || task.chartEnd > unionEnd) unionEnd = task.chartEnd;
  }

  let rangeStart =
    unionStart && unionStart < windowStart ? unionStart : windowStart;
  let rangeEnd = unionEnd && unionEnd > windowEnd ? unionEnd : windowEnd;
  if (bounds?.minStart) {
    const minStart = startOfDay(bounds.minStart);
    if (minStart < rangeStart) rangeStart = minStart;
  }
  if (bounds?.maxEnd) {
    const maxEnd = startOfDay(bounds.maxEnd);
    if (maxEnd > rangeEnd) rangeEnd = maxEnd;
  }

  const dayList = eachDayOfInterval({ start: rangeStart, end: rangeEnd });
  const days: TimelineDay[] = dayList.map((date, index) => ({
    index,
    date,
    isWeekend: isWeekend(date),
    isToday: isSameDay(date, dayAnchor),
  }));

  const months: TimelineMonth[] = [];
  for (const day of days) {
    const key = `${day.date.getFullYear()}-${String(day.date.getMonth() + 1).padStart(2, "0")}`;
    const current = months.at(-1);
    if (current?.key === key) {
      current.dayCount += 1;
      continue;
    }
    months.push({
      key,
      date: new Date(day.date.getFullYear(), day.date.getMonth(), 1),
      startIndex: day.index,
      dayCount: 1,
    });
  }

  const rows = scheduled
    .map((task) => {
      const startIndex = differenceInCalendarDays(task.chartStart, rangeStart);
      const spanDays =
        differenceInCalendarDays(task.chartEnd, task.chartStart) + 1;
      return {
        task,
        startIndex,
        spanDays,
        left: startIndex * DAY_WIDTH,
        width: spanDays * DAY_WIDTH,
      };
    })
    .sort((left, right) => {
      const byStart =
        left.task.chartStart.getTime() - right.task.chartStart.getTime();
      if (byStart !== 0) return byStart;
      const byEnd =
        left.task.chartEnd.getTime() - right.task.chartEnd.getTime();
      if (byEnd !== 0) return byEnd;
      return left.task.position - right.task.position;
    });

  return {
    days,
    months,
    rows,
    chartWidth: days.length * DAY_WIDTH,
    undatedCount,
  };
}
