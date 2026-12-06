import { differenceInCalendarDays } from "date-fns";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  ChartGantt,
  CornerLeftUp,
  ListTree,
} from "lucide-react";
import {
  type JSX,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { db } from "@/lib/db/db";
import { rescheduleTask, type SubtaskProgress } from "@/lib/db/tasks";
import type { ColumnSlug, TaskPriority } from "@/lib/db/schema";
import { toast } from "@/lib/toast";
import { getColumnIcon } from "@/lib/column";
import { getPriorityIcon } from "@/lib/priority";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { getCalendarTaskStatusClass } from "@/components/calendar/calendar-task-bar";
import { cn } from "@/lib/utils";
import {
  formatDayNumber,
  formatMonthYear,
  formatWeekdayNarrow,
} from "@/lib/format";
import { formatDayRange } from "@/lib/due-date-status";
import {
  BAR_HEIGHT,
  DAY_WIDTH,
  ROW_HEIGHT,
  SIDEBAR_WIDTH,
  canDragAdvanceInDirection,
  computeAutoScrollVelocity,
  computeDragDayDelta,
  computeEdgeZonePx,
  computeScrollLeftForBar,
  type TimelineDragMode,
  type TimelineModel,
  type TimelineRow as TimelineRowModel,
  type TimelineTaskInput,
} from "./timeline-model";
import { useLazyRowMount } from "./use-lazy-row";

export type TimelineGanttTask = TimelineTaskInput & {
  title: string;
  status: ColumnSlug;
  statusName: string;
  isFinal: boolean;
  priority: TaskPriority;
  /** Ticket key (`SLUG-12`); empty until the route resolves the project. */
  key: string;
  parentKey?: string;
  subtaskProgress?: SubtaskProgress;
};

const MONTH_ROW_HEIGHT = 28;
const DAY_ROW_HEIGHT = 36;
/** Rows above the fold render their contents on first paint. */
const INITIAL_MOUNT_ROWS = 16;
/** Pointer travel past which a press on a bar counts as a drag, not a click. */
const DRAG_CLICK_THRESHOLD_PX = 4;
/** Cap per-frame delta-time so background tab switches cannot cause scroll jumps. */
const MAX_AUTO_SCROLL_FRAME_MS = 50;
/** Scroll distance from either axis edge at which the timeline extends its range. */
const RANGE_EXPAND_MIN_PX = 400;
const RANGE_EXPAND_MAX_PX = 1600;

/** Resolves the positioned bar wrapper that parents the grabbed element. */
function positionedBarWrapper(element: HTMLElement): HTMLDivElement | null {
  const parent = element.parentElement;
  return parent instanceof HTMLDivElement ? parent : null;
}

type DragState = {
  pointerId: number;
  mode: TimelineDragMode;
  /** The bar's outer positioned element; mutated directly during the gesture. */
  barPositionedWrapper: HTMLDivElement;
  task: TimelineGanttTask;
  spanDays: number;
  startClientX: number;
  lastClientX: number;
  startScrollLeft: number;
  /** Day-quantised, clamped to the one-day minimum. */
  deltaDays: number;
  originLeft: number;
  originWidth: number;
  moved: boolean;
  /**
   * Edge-zone arming prevents immediate auto-scroll when a drag starts already
   * inside an edge zone and moves inward toward the chart center.
   */
  leftEdgeArmed: boolean;
  rightEdgeArmed: boolean;
};

/** Gesture plumbing shared by every row: drag start, move/up/cancel, click suppression. */
type TimelineGesture = {
  onStartDrag: (
    event: ReactPointerEvent<HTMLElement>,
    row: TimelineRowModel<TimelineGanttTask>,
    mode: TimelineDragMode,
  ) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onLostPointerCapture: (event: ReactPointerEvent<HTMLDivElement>) => void;
  suppressClickRef: RefObject<boolean>;
};

type TimelineGanttProps = {
  model: TimelineModel<TimelineGanttTask>;
  projectId: string;
  onOpenTask: (taskId: string) => void;
  onEmptyAction: () => void;
  onExtendRange?: (direction: "left" | "right") => void;
};

export default function TimelineGantt({
  model,
  projectId,
  onOpenTask,
  onEmptyAction,
  onExtendRange,
}: TimelineGanttProps): JSX.Element {
  const { t } = useTranslation("timeline");
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const didCenterOnTodayRef = useRef(false);
  const prevRangeStartRef = useRef<Date | null>(null);
  const onExtendRangeRef = useRef(onExtendRange);
  const modelEdgesRef = useRef<{
    firstMs: number | null;
    lastMs: number | null;
  }>({ firstMs: null, lastMs: null });
  const pendingExtendRef = useRef<{
    leftStartMs: number | null;
    rightEndMs: number | null;
  }>({ leftStartMs: null, rightEndMs: null });
  const autoScrollRef = useRef<{
    rafId: number | null;
    lastTime: number;
    remainderPx: number;
  }>({ rafId: null, lastTime: 0, remainderPx: 0 });
  const activeSmoothTargetRef = useRef<number | null>(null);
  const [activeRowId, setActiveRowId] = useState<string | null>(null);

  function stopAutoScroll() {
    const state = autoScrollRef.current;
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.lastTime = 0;
    state.remainderPx = 0;
  }

  function applyGestureGeometry(drag: DragState) {
    const offset = drag.deltaDays * DAY_WIDTH;
    if (drag.mode === "move") {
      drag.barPositionedWrapper.style.left = `${drag.originLeft + offset}px`;
      return;
    }
    if (drag.mode === "resize-start") {
      drag.barPositionedWrapper.style.left = `${drag.originLeft + offset}px`;
      drag.barPositionedWrapper.style.width = `${drag.originWidth - offset}px`;
      return;
    }
    drag.barPositionedWrapper.style.width = `${drag.originWidth + offset}px`;
  }

  function restoreGestureGeometry(drag: DragState) {
    drag.barPositionedWrapper.style.left = `${drag.originLeft}px`;
    drag.barPositionedWrapper.style.width = `${drag.originWidth}px`;
  }

  function syncDragFromPointerAndScroll(
    drag: DragState,
    container: HTMLDivElement,
  ) {
    const pointerDelta = drag.lastClientX - drag.startClientX;
    const scrollDelta = container.scrollLeft - drag.startScrollLeft;
    drag.deltaDays = computeDragDayDelta(
      drag.mode,
      drag.spanDays,
      pointerDelta,
      scrollDelta,
    );
    if (Math.abs(pointerDelta + scrollDelta) > DRAG_CLICK_THRESHOLD_PX) {
      drag.moved = true;
    }
    applyGestureGeometry(drag);
  }

  function maybeExtendRange(container: HTMLDivElement) {
    const extend = onExtendRangeRef.current;
    if (!extend) return;
    const visibleChartWidth = container.clientWidth - SIDEBAR_WIDTH;
    if (visibleChartWidth <= 0) return;

    const threshold = Math.min(
      RANGE_EXPAND_MAX_PX,
      Math.max(RANGE_EXPAND_MIN_PX, visibleChartWidth),
    );
    const remainingLeft = container.scrollLeft;
    const remainingRight =
      container.scrollWidth - (container.scrollLeft + container.clientWidth);
    const { firstMs, lastMs } = modelEdgesRef.current;

    if (
      firstMs !== null &&
      remainingLeft < threshold &&
      pendingExtendRef.current.leftStartMs !== firstMs
    ) {
      pendingExtendRef.current.leftStartMs = firstMs;
      extend("left");
    }
    if (
      lastMs !== null &&
      remainingRight < threshold &&
      pendingExtendRef.current.rightEndMs !== lastMs
    ) {
      pendingExtendRef.current.rightEndMs = lastMs;
      extend("right");
    }
  }

  function getActiveAutoScrollVelocity(
    drag: DragState,
    container: HTMLDivElement,
  ): number {
    if (!drag.moved) return 0;
    const rect = container.getBoundingClientRect();
    const visibleChartWidth = rect.width - SIDEBAR_WIDTH;
    const pointerX = drag.lastClientX - rect.left - SIDEBAR_WIDTH;
    const rawDeltaDays = Math.round(
      (drag.lastClientX -
        drag.startClientX +
        (container.scrollLeft - drag.startScrollLeft)) /
        DAY_WIDTH,
    );
    const allowLeft =
      drag.leftEdgeArmed &&
      canDragAdvanceInDirection(drag.mode, drag.spanDays, rawDeltaDays, "left");
    const allowRight =
      drag.rightEdgeArmed &&
      canDragAdvanceInDirection(
        drag.mode,
        drag.spanDays,
        rawDeltaDays,
        "right",
      );

    return computeAutoScrollVelocity({
      pointerX,
      visibleChartWidth,
      allowLeft,
      allowRight,
    });
  }

  function stepAutoScroll(now: number) {
    const state = autoScrollRef.current;
    const drag = dragRef.current;
    const container = scrollRef.current;
    if (!drag || !container) {
      stopAutoScroll();
      return;
    }

    const velocity = getActiveAutoScrollVelocity(drag, container);
    if (velocity === 0) {
      stopAutoScroll();
      return;
    }

    if (state.lastTime === 0) {
      state.lastTime = now;
      state.rafId = requestAnimationFrame(stepAutoScroll);
      return;
    }

    const dtSec =
      Math.min(now - state.lastTime, MAX_AUTO_SCROLL_FRAME_MS) / 1000;
    state.lastTime = now;
    const deltaPx = velocity * dtSec + state.remainderPx;
    const wholePx = Math.trunc(deltaPx);
    state.remainderPx = deltaPx - wholePx;

    if (wholePx !== 0) {
      container.scrollLeft += wholePx;
      syncDragFromPointerAndScroll(drag, container);
    }
    maybeExtendRange(container);

    state.rafId = requestAnimationFrame(stepAutoScroll);
  }

  function updateAutoScrollLoop() {
    const drag = dragRef.current;
    const container = scrollRef.current;
    if (!drag || !container) {
      stopAutoScroll();
      return;
    }
    const velocity = getActiveAutoScrollVelocity(drag, container);
    if (velocity === 0) {
      stopAutoScroll();
      return;
    }
    if (autoScrollRef.current.rafId === null) {
      autoScrollRef.current.lastTime = 0;
      autoScrollRef.current.remainderPx = 0;
      autoScrollRef.current.rafId = requestAnimationFrame(stepAutoScroll);
    }
  }

  function startDrag(
    event: ReactPointerEvent<HTMLElement>,
    row: TimelineRowModel<TimelineGanttTask>,
    mode: TimelineDragMode,
  ) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    // One gesture at a time; a second finger on another bar is ignored.
    if (dragRef.current) return;
    const container = scrollRef.current;
    const captureTarget = event.currentTarget;
    const barPositionedWrapper = positionedBarWrapper(captureTarget);
    if (!container || !barPositionedWrapper) return;
    captureTarget.setPointerCapture(event.pointerId);
    suppressClickRef.current = false;
    activeSmoothTargetRef.current = null;

    const rect = container.getBoundingClientRect();
    const visibleChartWidth = rect.width - SIDEBAR_WIDTH;
    const edgeZonePx = computeEdgeZonePx(visibleChartWidth);
    const startPointerX = event.clientX - rect.left - SIDEBAR_WIDTH;

    dragRef.current = {
      pointerId: event.pointerId,
      mode,
      barPositionedWrapper,
      task: row.task,
      spanDays: row.spanDays,
      startClientX: event.clientX,
      lastClientX: event.clientX,
      startScrollLeft: container.scrollLeft,
      deltaDays: 0,
      originLeft: row.left,
      originWidth: row.width,
      moved: false,
      leftEdgeArmed: startPointerX >= edgeZonePx,
      rightEdgeArmed: startPointerX <= visibleChartWidth - edgeZonePx,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const container = scrollRef.current;
    if (!drag || !container || event.pointerId !== drag.pointerId) return;

    drag.lastClientX = event.clientX;

    const rect = container.getBoundingClientRect();
    const visibleChartWidth = rect.width - SIDEBAR_WIDTH;
    const edgeZonePx = computeEdgeZonePx(visibleChartWidth);
    const pointerX = event.clientX - rect.left - SIDEBAR_WIDTH;

    if (
      !drag.leftEdgeArmed &&
      (pointerX >= edgeZonePx ||
        pointerX <= 0 ||
        event.clientX <= drag.startClientX - DRAG_CLICK_THRESHOLD_PX)
    ) {
      drag.leftEdgeArmed = true;
    }
    if (
      !drag.rightEdgeArmed &&
      (pointerX <= visibleChartWidth - edgeZonePx ||
        pointerX >= visibleChartWidth ||
        event.clientX >= drag.startClientX + DRAG_CLICK_THRESHOLD_PX)
    ) {
      drag.rightEdgeArmed = true;
    }

    syncDragFromPointerAndScroll(drag, container);
    updateAutoScrollLoop();
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    stopAutoScroll();
    if (drag.moved) suppressClickRef.current = true;
    void commitGesture(drag);
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    stopAutoScroll();
    restoreGestureGeometry(drag);
  }

  function handleLostPointerCapture(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    stopAutoScroll();
    restoreGestureGeometry(drag);
  }

  function handleContainerScroll() {
    const container = scrollRef.current;
    if (!container) return;
    if (
      activeSmoothTargetRef.current !== null &&
      Math.abs(container.scrollLeft - activeSmoothTargetRef.current) <= 2
    ) {
      activeSmoothTargetRef.current = null;
    }
    maybeExtendRange(container);
    const drag = dragRef.current;
    if (drag) {
      syncDragFromPointerAndScroll(drag, container);
    }
  }

  async function commitGesture(drag: DragState) {
    if (drag.deltaDays === 0) return;
    const { task, mode, deltaDays } = drag;
    try {
      await rescheduleTask(db, task.id, mode, deltaDays);
    } catch {
      restoreGestureGeometry(drag);
      toast.error(t("dragRescheduleFailed"));
    }
  }

  function openTaskFromGesture(taskId: string) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onOpenTask(taskId);
  }

  function scrollToPosition(target: number, behavior: ScrollBehavior) {
    const container = scrollRef.current;
    if (!container) return;
    const clampedTarget = Math.max(0, target);
    activeSmoothTargetRef.current =
      behavior === "smooth" ? clampedTarget : null;
    container.scrollTo({ left: clampedTarget, behavior });
  }

  const scrollToToday = (behavior: ScrollBehavior) => {
    const container = scrollRef.current;
    const todayIndex = model.days.findIndex((day) => day.isToday);
    if (!container || todayIndex < 0) return;
    const visibleChart = container.clientWidth - SIDEBAR_WIDTH;
    const target = todayIndex * DAY_WIDTH + DAY_WIDTH / 2 - visibleChart / 2;
    scrollToPosition(target, behavior);
  };

  function scrollToRow(row: TimelineRowModel<TimelineGanttTask>) {
    const container = scrollRef.current;
    if (!container) return;
    const visibleChart = container.clientWidth - SIDEBAR_WIDTH;
    const target = computeScrollLeftForBar(row.left, row.width, visibleChart);
    scrollToPosition(target, "smooth");
  }

  useEffect(() => {
    return () => {
      stopAutoScroll();
    };
  }, []);

  // Centre the viewport on today on mount, and preserve viewport + in-flight
  // drag coordinates whenever earlier days are prepended to the axis.
  useLayoutEffect(() => {
    onExtendRangeRef.current = onExtendRange;
    const firstDay = model.days[0]?.date ?? null;
    const lastDay = model.days.at(-1)?.date ?? null;
    modelEdgesRef.current = {
      firstMs: firstDay ? firstDay.getTime() : null,
      lastMs: lastDay ? lastDay.getTime() : null,
    };

    const container = scrollRef.current;
    if (!container || !firstDay) return;

    if (!didCenterOnTodayRef.current) {
      didCenterOnTodayRef.current = true;
      prevRangeStartRef.current = firstDay;
      const todayIndex = model.days.findIndex((day) => day.isToday);
      if (todayIndex >= 0) {
        const visibleChart = container.clientWidth - SIDEBAR_WIDTH;
        const target =
          todayIndex * DAY_WIDTH + DAY_WIDTH / 2 - visibleChart / 2;
        container.scrollLeft = Math.max(0, target);
      }
      return;
    }

    const prevStart = prevRangeStartRef.current;
    prevRangeStartRef.current = firstDay;
    pendingExtendRef.current.leftStartMs = null;
    pendingExtendRef.current.rightEndMs = null;

    if (prevStart) {
      const prependedDays = differenceInCalendarDays(prevStart, firstDay);
      if (prependedDays !== 0) {
        const shiftPx = prependedDays * DAY_WIDTH;
        container.scrollLeft += shiftPx;
        if (dragRef.current) {
          dragRef.current.originLeft += shiftPx;
          dragRef.current.startScrollLeft += shiftPx;
        }
        if (activeSmoothTargetRef.current !== null) {
          const shiftedTarget = Math.max(
            0,
            activeSmoothTargetRef.current + shiftPx,
          );
          activeSmoothTargetRef.current = shiftedTarget;
          container.scrollTo({ left: shiftedTarget, behavior: "smooth" });
        }
      }
    }

    const drag = dragRef.current;
    if (drag) {
      if (!drag.barPositionedWrapper.isConnected) {
        dragRef.current = null;
        stopAutoScroll();
      } else {
        applyGestureGeometry(drag);
      }
    }
  }, [model, onExtendRange]);

  const hasRows = model.rows.length > 0;
  const gesture: TimelineGesture = {
    onStartDrag: startDrag,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
    onLostPointerCapture: handleLostPointerCapture,
    suppressClickRef,
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border/80 px-3 py-2 sm:px-4">
        <h1 className="truncate text-sm font-semibold text-foreground">
          {t("title")}
        </h1>
        <Button
          variant="outline"
          size="xs"
          className="min-h-11 touch-manipulation sm:min-h-0"
          onClick={() => scrollToToday("smooth")}
        >
          {t("today")}
        </Button>
      </div>

      {model.undatedCount > 0 && (
        <div className="border-b border-border/60 bg-muted/30 px-3 py-1.5 text-[11px] text-muted-foreground sm:px-4">
          <span>{t("undatedNote", { count: model.undatedCount })} </span>
          <Link
            to="/project/$projectId/board"
            params={{ projectId }}
            className="font-medium underline underline-offset-2 transition-colors hover:text-foreground"
          >
            {t("undatedNoteLink")}
          </Link>
        </div>
      )}

      {!hasRows ? (
        <div className="flex min-h-0 flex-1 items-center justify-center bg-muted/20 p-6">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon" className="size-12">
                <ChartGantt className="size-6" aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
              <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row justify-center gap-2">
              <Button size="sm" onClick={onEmptyAction}>
                {t("emptyAction")}
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      ) : (
        <div
          ref={scrollRef}
          onScroll={handleContainerScroll}
          onWheel={() => {
            activeSmoothTargetRef.current = null;
          }}
          onTouchStart={() => {
            activeSmoothTargetRef.current = null;
          }}
          className="min-h-0 flex-1 overflow-auto overscroll-x-contain"
        >
          <div
            className="relative"
            style={{ width: SIDEBAR_WIDTH + model.chartWidth }}
          >
            {/* Sticky two-row header: month labels above weekday/day cells. */}
            <div className="sticky top-0 z-30">
              <div
                className="flex border-b border-border bg-background"
                style={{ height: MONTH_ROW_HEIGHT }}
              >
                <div
                  className="sticky left-0 z-10 h-full shrink-0 border-r border-border bg-background"
                  style={{ width: SIDEBAR_WIDTH }}
                />
                <div
                  className="relative h-full shrink-0"
                  style={{ width: model.chartWidth }}
                >
                  {model.months.map((month) => (
                    <div
                      key={month.key}
                      title={formatMonthYear(month.date)}
                      className="absolute top-0 flex h-full items-center overflow-hidden border-r border-border/60 px-2 text-[11px] font-medium text-foreground"
                      style={{
                        left: month.startIndex * DAY_WIDTH,
                        width: month.dayCount * DAY_WIDTH,
                      }}
                    >
                      <span className="truncate">
                        {formatMonthYear(month.date)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div
                className="flex border-b border-border bg-background"
                style={{ height: DAY_ROW_HEIGHT }}
              >
                <div
                  className="sticky left-0 z-10 flex h-full shrink-0 items-end border-r border-border bg-background px-3 pb-1.5"
                  style={{ width: SIDEBAR_WIDTH }}
                >
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("task")}
                  </span>
                </div>
                <div
                  className="flex h-full shrink-0"
                  style={{ width: model.chartWidth }}
                >
                  {model.days.map((day) => (
                    <div
                      key={day.index}
                      className={cn(
                        "flex h-full w-10 shrink-0 flex-col items-center justify-center border-r border-border/50",
                        day.isWeekend && "bg-muted/40",
                        day.isToday && "bg-primary/10",
                      )}
                    >
                      <span className="text-[9px] font-medium uppercase leading-none text-muted-foreground">
                        {formatWeekdayNarrow(day.date)}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] leading-tight tabular-nums text-foreground",
                          day.isToday && "font-bold text-primary",
                        )}
                      >
                        {formatDayNumber(day.date)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Rows: one flex component each — sticky sidebar cell + chart
                cell — inside the shared overflow container. */}
            <div className="relative">
              {/* Weekend / today tint columns behind the bars. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-0"
                style={{ left: SIDEBAR_WIDTH, width: model.chartWidth }}
              >
                {model.days.map((day) =>
                  day.isWeekend || day.isToday ? (
                    <div
                      key={day.index}
                      className={cn(
                        "absolute inset-y-0",
                        day.isToday ? "bg-primary/10" : "bg-muted/30",
                      )}
                      style={{
                        left: day.index * DAY_WIDTH,
                        width: DAY_WIDTH,
                      }}
                    />
                  ) : null,
                )}
              </div>

              {model.rows.map((row, index) => (
                <TimelineRow
                  key={row.task.id}
                  row={row}
                  index={index}
                  chartWidth={model.chartWidth}
                  rootRef={scrollRef}
                  onOpenTask={onOpenTask}
                  onOpenFromGesture={openTaskFromGesture}
                  onScrollToRow={scrollToRow}
                  gesture={gesture}
                  isActive={activeRowId === row.task.id}
                  onActiveRowChange={setActiveRowId}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type TimelineRowProps = {
  row: TimelineRowModel<TimelineGanttTask>;
  index: number;
  chartWidth: number;
  rootRef: RefObject<HTMLDivElement | null>;
  onOpenTask: (taskId: string) => void;
  onOpenFromGesture: (taskId: string) => void;
  onScrollToRow: (row: TimelineRowModel<TimelineGanttTask>) => void;
  gesture: TimelineGesture;
  /** Whether this row is the shared active (hovered/focused) row. */
  isActive: boolean;
  onActiveRowChange: (taskId: string | null) => void;
};

function TimelineRow({
  row,
  index,
  chartWidth,
  rootRef,
  onOpenTask,
  onOpenFromGesture,
  onScrollToRow,
  gesture,
  isActive,
  onActiveRowChange,
}: TimelineRowProps): JSX.Element {
  const { t } = useTranslation("timeline");
  const { t: tCommon } = useTranslation("common");
  const { rowRef, mounted } = useLazyRowMount(rootRef, {
    initiallyMounted: index < INITIAL_MOUNT_ROWS,
  });
  const barWrapperRef = useRef<HTMLDivElement>(null);
  const [offscreenSide, setOffscreenSide] = useState<"left" | "right" | null>(
    null,
  );
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    const root = rootRef.current;
    const bar = barWrapperRef.current;
    if (!root || !bar || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (
            entry.isIntersecting ||
            !entry.rootBounds ||
            entry.rootBounds.width <= 0
          ) {
            setOffscreenSide(null);
            continue;
          }
          if (entry.boundingClientRect.right <= entry.rootBounds.left) {
            setOffscreenSide("left");
          } else if (entry.boundingClientRect.left >= entry.rootBounds.right) {
            setOffscreenSide("right");
          } else {
            setOffscreenSide(null);
          }
        }
      },
      {
        root,
        rootMargin: `240px 0px 240px -${SIDEBAR_WIDTH}px`,
      },
    );
    observer.observe(bar);
    return () => observer.disconnect();
  }, [mounted, rootRef]);
  const { task } = row;
  const range = formatDayRange(task.chartStart, task.chartEnd);
  const label = task.key ? `${task.key} · ${task.title}` : task.title;
  const hasSubtasks =
    task.subtaskProgress !== undefined && task.subtaskProgress.total > 0;
  const hierarchyLabel = task.parentKey
    ? t("subtaskOf", { parentKey: task.parentKey })
    : hasSubtasks
      ? t("subtaskProgress", {
          done: task.subtaskProgress!.done,
          count: task.subtaskProgress!.total,
        })
      : null;
  const accessibleLabel = hierarchyLabel
    ? `${label} (${hierarchyLabel})`
    : label;
  const priorityLabels: Record<TaskPriority, string> = {
    urgent: tCommon("priority.urgent"),
    high: tCommon("priority.high"),
    medium: tCommon("priority.medium"),
    low: tCommon("priority.low"),
    "no-priority": tCommon("priority.noPriority"),
  };
  const priorityText = priorityLabels[task.priority];

  return (
    <div
      ref={rowRef}
      className="relative z-10 flex border-b border-border/60"
      style={{ height: ROW_HEIGHT }}
      onMouseEnter={() => onActiveRowChange(task.id)}
      onMouseLeave={() => onActiveRowChange(null)}
      onFocus={() => onActiveRowChange(task.id)}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) {
          return;
        }
        onActiveRowChange(null);
      }}
    >
      {mounted && (
        <>
          <div
            className="sticky left-0 z-20 h-full shrink-0 border-r border-border bg-background"
            style={{ width: SIDEBAR_WIDTH }}
          >
            {isActive && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-accent"
              />
            )}
            <button
              type="button"
              onClick={() => onOpenTask(task.id)}
              className="relative flex h-full w-full items-center gap-2 px-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-6 w-1.5 shrink-0 rounded-full border",
                  getCalendarTaskStatusClass(task.status),
                )}
              />
              {task.key && (
                <span className="w-14 shrink-0 truncate font-mono text-[11px] text-muted-foreground">
                  {task.key}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-xs text-foreground">
                {task.title}
              </span>
              {task.parentKey && (
                <span
                  title={t("subtaskOf", { parentKey: task.parentKey })}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded bg-muted/70 px-1 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
                >
                  <CornerLeftUp
                    className="size-2.5 shrink-0"
                    aria-hidden="true"
                  />
                  {task.parentKey}
                </span>
              )}
              {hasSubtasks && (
                <span
                  title={t("subtaskProgress", {
                    done: task.subtaskProgress!.done,
                    count: task.subtaskProgress!.total,
                  })}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-medium tabular-nums",
                    task.subtaskProgress!.done === task.subtaskProgress!.total
                      ? "bg-success/10 text-success-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <ListTree className="size-2.5 shrink-0" aria-hidden="true" />
                  {task.subtaskProgress!.done}/{task.subtaskProgress!.total}
                </span>
              )}
            </button>
          </div>
          <div
            className={cn(
              "relative h-full shrink-0 transition-colors",
              isActive && "bg-accent/50",
            )}
            style={{ width: chartWidth }}
          >
            {offscreenSide && (
              <button
                type="button"
                aria-label={t("scrollToTask", {
                  label: accessibleLabel,
                  range,
                })}
                title={t("scrollToTask", { label: accessibleLabel, range })}
                onClick={() => onScrollToRow(row)}
                className="sticky z-10 flex cursor-pointer items-center justify-center rounded-md border border-border bg-background/95 text-muted-foreground shadow-xs transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{
                  left: SIDEBAR_WIDTH + 8,
                  marginTop: (ROW_HEIGHT - BAR_HEIGHT) / 2,
                  width: BAR_HEIGHT,
                  height: BAR_HEIGHT,
                }}
              >
                <ArrowRight
                  className={cn(
                    "size-3.5",
                    offscreenSide === "left" && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
            )}
            <div
              ref={barWrapperRef}
              className="absolute z-10 touch-none select-none"
              style={{
                left: row.left,
                width: row.width,
                top: (ROW_HEIGHT - BAR_HEIGHT) / 2,
                height: BAR_HEIGHT,
              }}
              onPointerMove={gesture.onPointerMove}
              onPointerUp={gesture.onPointerUp}
              onPointerCancel={gesture.onPointerCancel}
              onLostPointerCapture={gesture.onLostPointerCapture}
              onClick={() => {
                // Swallow the post-drag click on handles/edges so a
                // drag never leaks a stale flag into a later click.
                gesture.suppressClickRef.current = false;
              }}
            >
              <Tooltip open={previewOpen} onOpenChange={setPreviewOpen}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={t("taskBarLabel", {
                      label: accessibleLabel,
                      range,
                    })}
                    data-task-status={task.status}
                    onPointerDown={(event) => {
                      setPreviewOpen(false);
                      gesture.onStartDrag(event, row, "move");
                    }}
                    onClick={() => onOpenFromGesture(task.id)}
                    className={cn(
                      "absolute inset-0 flex cursor-grab items-center overflow-hidden rounded-md border px-2 text-left text-[11px] font-medium leading-none text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
                      getCalendarTaskStatusClass(task.status),
                    )}
                  >
                    <span
                      className="pointer-events-none min-w-0 flex-1 truncate"
                      style={{ position: "sticky", left: SIDEBAR_WIDTH }}
                    >
                      {task.title}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  align="start"
                  sideOffset={8}
                  className="pointer-events-none w-72 [--viewport-inline-padding:0px]"
                >
                  <div className="space-y-1.5 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="font-mono">{task.key}</span>
                      <span aria-hidden="true">·</span>
                      {getColumnIcon(task.status, task.isFinal)}
                      <span className="truncate">{task.statusName}</span>
                      <span className="ml-auto flex items-center gap-1">
                        {getPriorityIcon(task.priority)}
                        <span className="sr-only">{priorityText}</span>
                      </span>
                    </div>
                    <p className="text-sm font-medium leading-snug">
                      {task.title}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <CalendarDays
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{range}</span>
                    </div>
                    {task.parentKey && (
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <CornerLeftUp
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {t("subtaskOf", { parentKey: task.parentKey })}
                        </span>
                      </div>
                    )}
                    {hasSubtasks && (
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <ListTree
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">
                          {t("subtaskProgress", {
                            done: task.subtaskProgress!.done,
                            count: task.subtaskProgress!.total,
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
              <div
                aria-hidden="true"
                onPointerDown={(event) =>
                  gesture.onStartDrag(event, row, "resize-start")
                }
                className="absolute left-0 top-0 z-10 h-full w-3 cursor-ew-resize"
              />
              <div
                aria-hidden="true"
                onPointerDown={(event) =>
                  gesture.onStartDrag(event, row, "resize-end")
                }
                className="absolute right-0 top-0 z-10 h-full w-3 cursor-ew-resize"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
