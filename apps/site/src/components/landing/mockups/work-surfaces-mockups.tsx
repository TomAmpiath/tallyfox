import type { ReactNode } from "react";
import { clsx } from "clsx";
import {
  FeatureShowcase,
  type FeatureShowcaseTab,
} from "@/components/landing/feature-showcase";
import { Keycap } from "@/components/landing/keycap";

type LabelTone = "blue" | "violet" | "amber" | "emerald" | "slate";

const LABEL_PILL_STYLES: Record<LabelTone, string> = {
  blue: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:bg-blue-400/15 dark:text-blue-300 dark:ring-blue-400/25",
  violet:
    "bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:bg-violet-400/15 dark:text-violet-300 dark:ring-violet-400/25",
  amber:
    "bg-amber-500/12 text-amber-800 ring-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/25",
  emerald:
    "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/25",
  slate:
    "bg-neutral-500/10 text-neutral-700 ring-neutral-500/20 dark:bg-neutral-400/15 dark:text-neutral-300 dark:ring-neutral-400/25",
};

type SurfaceKey = "Board" | "List" | "Calendar" | "Timeline";

const SURFACES: readonly SurfaceKey[] = [
  "Board",
  "List",
  "Calendar",
  "Timeline",
];

function LabelPill({ name, tone }: { name: string; tone: LabelTone }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-1.5 py-0.5 text-[9.5px] leading-none font-medium ring-1 ring-inset",
        LABEL_PILL_STYLES[tone],
      )}
    >
      {name}
    </span>
  );
}

function PriorityBars({ level }: { level: "high" | "medium" | "low" }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-end gap-[1.5px]"
    >
      <span
        className={clsx(
          "h-1.5 w-[2px] rounded-full",
          level === "high" ? "bg-amber-500" : "bg-muted-foreground/50",
        )}
      />
      <span
        className={clsx(
          "h-2 w-[2px] rounded-full",
          level === "high"
            ? "bg-amber-500"
            : level === "medium"
              ? "bg-muted-foreground/60"
              : "bg-muted-foreground/25",
        )}
      />
      <span
        className={clsx(
          "h-2.5 w-[2px] rounded-full",
          level === "high" ? "bg-amber-500" : "bg-muted-foreground/25",
        )}
      />
    </span>
  );
}

function StatusDot({
  slug,
}: {
  slug: "to-do" | "in-progress" | "in-review" | "done";
}) {
  if (slug === "done") {
    return (
      <span
        aria-hidden="true"
        className="flex size-3 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
      >
        <svg viewBox="0 0 12 12" fill="none" className="size-2.5">
          <path
            d="M3 6.2 5.1 8.3 9.2 4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={clsx(
        "size-2.5 shrink-0 rounded-full border-[1.5px]",
        slug === "to-do" && "border-neutral-400 dark:border-neutral-500",
        slug === "in-progress" &&
          "border-[var(--landing-accent)] bg-[var(--landing-accent)]/25",
        slug === "in-review" && "border-amber-500 bg-amber-500/20",
      )}
    />
  );
}

function MockupWindow({
  activeSurface,
  rightSlot,
  children,
}: {
  activeSurface?: SurfaceKey;
  rightSlot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-[14px] border border-[var(--landing-rail-strong)] bg-card shadow-[0_22px_52px_-22px_rgba(23,78,207,0.22),0_4px_14px_-4px_rgba(15,23,42,0.08)] select-none dark:border-white/12 dark:shadow-[0_26px_64px_-20px_rgba(0,0,0,0.84)]"
    >
      {/* Compact Nanoboard project bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-3 py-2 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-[var(--landing-accent)]" />
          <span className="truncate font-heading text-xs font-semibold tracking-tight text-foreground">
            Website relaunch
          </span>
          <span className="shrink-0 rounded border border-border/80 bg-muted/70 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-muted-foreground">
            WR
          </span>
        </div>

        {activeSurface ? (
          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-md border border-border/80 bg-muted/50 p-0.5 text-[10px]">
              {SURFACES.map((surface) => (
                <span
                  key={surface}
                  className={clsx(
                    "rounded-[4px] px-1.5 py-0.5 transition-colors",
                    surface === activeSurface
                      ? "bg-card font-medium text-foreground shadow-2xs"
                      : "hidden text-muted-foreground sm:inline",
                  )}
                >
                  {surface}
                </span>
              ))}
            </div>
            {rightSlot}
          </div>
        ) : (
          rightSlot
        )}
      </div>

      {children}
    </div>
  );
}

/**
 * 1. Kanban Board Mockup — columns, WR-1 task keys, and an elevated dragged card.
 */
export function KanbanBoardMockup() {
  return (
    <MockupWindow activeSurface="Board">
      <div className="grid grid-cols-2 gap-2.5 bg-muted/20 p-3 sm:grid-cols-3 sm:p-3.5">
        {/* Column: To Do */}
        <div className="flex min-w-0 flex-col rounded-xl border border-border/70 bg-muted/35 p-2">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="flex min-w-0 items-center gap-1.5">
              <StatusDot slug="to-do" />
              <span className="truncate text-[11px] font-medium text-foreground">
                To Do
              </span>
              <span className="font-mono text-[9.5px] text-muted-foreground">
                2
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="rounded-lg border border-border/80 bg-card p-2 shadow-2xs">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[9.5px] text-muted-foreground">
                  WR-1
                </span>
                <PriorityBars level="medium" />
              </div>
              <p className="text-[11.5px] leading-snug font-medium text-foreground">
                Draft homepage copy
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <LabelPill name="Copy" tone="blue" />
              </div>
              <div className="mt-2 border-t border-border/50 pt-1.5 font-mono text-[9.5px] text-muted-foreground">
                May 14
              </div>
            </div>

            <div className="rounded-lg border border-border/80 bg-card p-2 shadow-2xs">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[9.5px] text-muted-foreground">
                  WR-2
                </span>
                <PriorityBars level="low" />
              </div>
              <p className="text-[11.5px] leading-snug font-medium text-foreground">
                Collect brand assets
              </p>
              <div className="mt-1.5 flex items-center justify-between">
                <LabelPill name="Design" tone="amber" />
                <span className="font-mono text-[9.5px] text-muted-foreground">
                  2/3
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Column: In Progress (with elevated dragged card + drop placeholder) */}
        <div className="flex min-w-0 flex-col rounded-xl border border-border/70 bg-muted/35 p-2">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="flex min-w-0 items-center gap-1.5">
              <StatusDot slug="in-progress" />
              <span className="truncate text-[11px] font-medium text-foreground">
                In Progress
              </span>
              <span className="font-mono text-[9.5px] text-muted-foreground">
                2
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {/* Elevated card mid-drag */}
            <div className="relative z-10 -rotate-[1.75deg] rounded-lg border border-[var(--landing-accent)]/55 bg-card p-2 shadow-[0_14px_26px_-10px_rgba(23,78,207,0.32),0_2px_6px_-1px_rgba(15,23,42,0.08)] ring-2 ring-[var(--landing-accent)]/15 dark:shadow-[0_16px_30px_-8px_rgba(0,0,0,0.75)]">
              <div className="mb-1 flex items-center justify-between gap-1">
                <span className="flex items-center gap-1 font-mono text-[9.5px] font-medium text-[var(--landing-accent)]">
                  <svg
                    viewBox="0 0 8 12"
                    fill="currentColor"
                    className="h-2.5 w-1.5 opacity-75"
                  >
                    <circle cx="2" cy="2" r="1" />
                    <circle cx="6" cy="2" r="1" />
                    <circle cx="2" cy="6" r="1" />
                    <circle cx="6" cy="6" r="1" />
                    <circle cx="2" cy="10" r="1" />
                    <circle cx="6" cy="10" r="1" />
                  </svg>
                  WR-3
                </span>
                <PriorityBars level="high" />
              </div>
              <p className="text-[11.5px] leading-snug font-medium text-foreground">
                Build launch section
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <LabelPill name="Frontend" tone="blue" />
                <LabelPill name="UI" tone="emerald" />
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-border/50 pt-1.5">
                <span className="rounded bg-amber-500/12 px-1 py-0.5 font-mono text-[9.5px] font-medium text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                  Today
                </span>
                <span className="font-mono text-[9px] text-[var(--landing-accent)]">
                  Moving
                </span>
              </div>
            </div>

            {/* Dashed drop slot */}
            <div className="h-7 rounded-lg border border-dashed border-[var(--landing-accent)]/45 bg-[var(--landing-accent-soft)]/50" />

            <div className="rounded-lg border border-border/80 bg-card p-2 shadow-2xs">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[9.5px] text-muted-foreground">
                  WR-6
                </span>
                <PriorityBars level="high" />
              </div>
              <p className="text-[11.5px] leading-snug font-medium text-foreground">
                Refine timeline drag
              </p>
              <div className="mt-1.5 flex items-center gap-1">
                <LabelPill name="Timeline" tone="violet" />
              </div>
            </div>
          </div>
        </div>

        {/* Column: Done (final column, shown sm+) */}
        <div className="hidden min-w-0 flex-col rounded-xl border border-border/70 bg-muted/35 p-2 sm:flex">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="flex min-w-0 items-center gap-1.5">
              <StatusDot slug="done" />
              <span className="truncate text-[11px] font-medium text-foreground">
                Done
              </span>
              <span className="font-mono text-[9.5px] text-muted-foreground">
                2
              </span>
            </span>
          </div>

          <div className="flex flex-1 flex-col gap-2">
            <div className="rounded-lg border border-border/60 bg-background/65 p-2">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[9.5px] text-muted-foreground">
                  WR-5
                </span>
                <PriorityBars level="low" />
              </div>
              <p className="text-[11.5px] leading-snug font-medium text-muted-foreground">
                Offline PWA precache
              </p>
              <div className="mt-1.5">
                <LabelPill name="PWA" tone="slate" />
              </div>
            </div>

            <div className="rounded-lg border border-border/60 bg-background/65 p-2">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[9.5px] text-muted-foreground">
                  WR-7
                </span>
                <PriorityBars level="low" />
              </div>
              <p className="text-[11.5px] leading-snug font-medium text-muted-foreground">
                Finalize color tokens
              </p>
              <div className="mt-1.5">
                <LabelPill name="Design" tone="amber" />
              </div>
            </div>

            <div className="mt-auto rounded-md border border-dashed border-border/80 py-1 text-center text-[9.5px] text-muted-foreground">
              Archive completed
            </div>
          </div>
        </div>
      </div>
    </MockupWindow>
  );
}

interface ListGroup {
  name: string;
  slug: "in-progress" | "to-do" | "done";
  rows: ReadonlyArray<{
    key: string;
    title: string;
    label: { name: string; tone: LabelTone };
    due: string;
    dueToday?: boolean;
    priority: "high" | "medium" | "low";
    highlighted?: boolean;
  }>;
}

const LIST_GROUPS: readonly ListGroup[] = [
  {
    name: "In Progress",
    slug: "in-progress",
    rows: [
      {
        key: "WR-3",
        title: "Build launch section",
        label: { name: "Frontend", tone: "blue" },
        due: "Today",
        dueToday: true,
        priority: "high",
        highlighted: true,
      },
      {
        key: "WR-6",
        title: "Refine timeline bar drag",
        label: { name: "Timeline", tone: "violet" },
        due: "May 16",
        priority: "high",
      },
    ],
  },
  {
    name: "To Do",
    slug: "to-do",
    rows: [
      {
        key: "WR-1",
        title: "Draft homepage copy",
        label: { name: "Copy", tone: "blue" },
        due: "May 14",
        priority: "medium",
      },
      {
        key: "WR-2",
        title: "Collect brand assets",
        label: { name: "Design", tone: "amber" },
        due: "May 21",
        priority: "low",
      },
    ],
  },
  {
    name: "Done",
    slug: "done",
    rows: [
      {
        key: "WR-5",
        title: "Set up offline PWA precache",
        label: { name: "PWA", tone: "slate" },
        due: "May 12",
        priority: "low",
      },
    ],
  },
];

/**
 * 2. Grouped List View Mockup — status-grouped rows with keys, labels, due dates & priority.
 */
export function ListViewMockup() {
  return (
    <MockupWindow activeSurface="List">
      <div className="divide-y divide-border/70 bg-card">
        {LIST_GROUPS.map((group) => (
          <div key={group.slug}>
            {/* Group Header */}
            <div className="flex items-center justify-between bg-muted/40 px-3.5 py-1.5">
              <div className="flex items-center gap-2">
                <svg
                  viewBox="0 0 12 12"
                  fill="none"
                  className="size-2.5 text-muted-foreground"
                >
                  <path
                    d="m3 4.5 3 3 3-3"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <StatusDot slug={group.slug} />
                <span className="text-[11px] font-medium text-foreground">
                  {group.name}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {group.rows.length}
                </span>
              </div>
              <span className="font-mono text-[9.5px] text-muted-foreground/70">
                + Add
              </span>
            </div>

            {/* Task Rows */}
            <div className="divide-y divide-border/50">
              {group.rows.map((row) => (
                <div
                  key={row.key}
                  className={clsx(
                    "flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-xs",
                    row.highlighted &&
                      "bg-[var(--landing-accent-soft)]/50 dark:bg-[var(--landing-accent-soft)]/30",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-9 shrink-0 font-mono text-[10px] text-muted-foreground">
                      {row.key}
                    </span>
                    <span
                      className={clsx(
                        "truncate text-[12px] font-medium",
                        group.slug === "done"
                          ? "text-muted-foreground"
                          : "text-foreground",
                      )}
                    >
                      {row.title}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden sm:inline-flex">
                      <LabelPill name={row.label.name} tone={row.label.tone} />
                    </span>
                    <span
                      className={clsx(
                        "w-11 text-right font-mono text-[10px]",
                        row.dueToday
                          ? "rounded bg-amber-500/12 px-1 py-0.5 text-center font-medium text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {row.due}
                    </span>
                    <PriorityBars level={row.priority} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </MockupWindow>
  );
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

interface CalendarWeek {
  days: readonly number[];
  todayDay?: number;
  events: ReadonlyArray<{
    key: string;
    label: string;
    colStartClass: string;
    colSpanClass: string;
    tone: "blue" | "amber" | "violet" | "emerald";
  }>;
}

const CALENDAR_WEEKS: readonly CalendarWeek[] = [
  {
    days: [11, 12, 13, 14, 15, 16, 17],
    todayDay: 14,
    events: [
      {
        key: "WR-6",
        label: "WR-6 · Timeline drag",
        colStartClass: "col-start-2",
        colSpanClass: "col-span-4",
        tone: "blue",
      },
      {
        key: "WR-3",
        label: "WR-3 · Launch",
        colStartClass: "col-start-3",
        colSpanClass: "col-span-2",
        tone: "amber",
      },
      {
        key: "WR-1",
        label: "WR-1 · Copy",
        colStartClass: "col-start-4",
        colSpanClass: "col-span-2",
        tone: "violet",
      },
    ],
  },
  {
    days: [18, 19, 20, 21, 22, 23, 24],
    events: [
      {
        key: "WR-4",
        label: "WR-4 · Verify docs search",
        colStartClass: "col-start-1",
        colSpanClass: "col-span-3",
        tone: "emerald",
      },
      {
        key: "WR-2",
        label: "WR-2 · Assets",
        colStartClass: "col-start-4",
        colSpanClass: "col-span-2",
        tone: "amber",
      },
    ],
  },
  {
    days: [25, 26, 27, 28, 29, 30, 31],
    events: [
      {
        key: "WR-8",
        label: "WR-8 · Publish release notes",
        colStartClass: "col-start-2",
        colSpanClass: "col-span-3",
        tone: "violet",
      },
    ],
  },
];

const CALENDAR_SPAN_STYLES: Record<
  CalendarWeek["events"][number]["tone"],
  string
> = {
  blue: "border-[var(--landing-accent)]/35 bg-[var(--landing-accent)]/14 text-[var(--landing-accent)] dark:bg-[var(--landing-accent)]/22",
  amber:
    "border-amber-500/35 bg-amber-500/14 text-amber-800 dark:bg-amber-400/18 dark:text-amber-300",
  violet:
    "border-violet-500/35 bg-violet-500/12 text-violet-700 dark:bg-violet-400/18 dark:text-violet-300",
  emerald:
    "border-emerald-500/35 bg-emerald-500/14 text-emerald-700 dark:bg-emerald-400/18 dark:text-emerald-300",
};

/**
 * 3. Month Calendar View Mockup — 7-day month grid with multi-day task spans & Today badge.
 */
export function CalendarViewMockup() {
  return (
    <MockupWindow
      activeSurface="Calendar"
      rightSlot={
        <span className="hidden rounded border border-border/80 bg-background px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground sm:inline">
          May 2026
        </span>
      }
    >
      {/* Weekday header */}
      <div className="grid grid-cols-7 border-b border-border/70 bg-muted/30">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="border-r border-border/50 py-1.5 text-center font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase last:border-r-0"
          >
            <span className="sm:hidden">{day.slice(0, 1)}</span>
            <span className="hidden sm:inline">{day}</span>
          </div>
        ))}
      </div>

      {/* 3 Week Grid Rows */}
      <div className="divide-y divide-border/70 bg-card">
        {CALENDAR_WEEKS.map((week, weekIdx) => (
          <div key={weekIdx} className="relative min-h-[84px]">
            {/* Background 7-column vertical hairlines & Today wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-7"
            >
              {week.days.map((day) => (
                <div
                  key={day}
                  className={clsx(
                    "border-r border-border/45 last:border-r-0",
                    day === week.todayDay &&
                      "bg-[var(--landing-accent-soft)]/50",
                  )}
                />
              ))}
            </div>

            {/* Day numbers row */}
            <div className="relative z-10 grid grid-cols-7">
              {week.days.map((day) => {
                const isToday = day === week.todayDay;
                return (
                  <div key={day} className="px-1.5 pt-1.5 pb-1">
                    <span
                      className={clsx(
                        "inline-flex size-4.5 items-center justify-center rounded-full font-mono text-[9.5px]",
                        isToday
                          ? "bg-[var(--landing-accent)] font-semibold text-white"
                          : "text-muted-foreground",
                      )}
                    >
                      {day}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Stacked multi-day & single-day task spans in normal flow */}
            <div className="relative z-10 grid grid-cols-7 gap-y-1 px-1 pb-2">
              {week.events.map((event) => (
                <div
                  key={event.key}
                  className={clsx(
                    "truncate rounded-[5px] border px-1.5 py-0.5 text-[9.5px] leading-tight font-medium",
                    event.colStartClass,
                    event.colSpanClass,
                    CALENDAR_SPAN_STYLES[event.tone],
                  )}
                >
                  {event.label}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border/70 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span>May 2026 · 6 dated tasks</span>
        <span className="text-[var(--landing-accent)]">Today: May 14</span>
      </div>
    </MockupWindow>
  );
}

const TIMELINE_DAYS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19] as const;

interface TimelineTask {
  key: string;
  title: string;
  slug: "done" | "in-progress" | "to-do" | "in-review";
  leftPct: number;
  widthPct: number;
  dateRange: string;
  active?: boolean;
}

const TIMELINE_TASKS: readonly TimelineTask[] = [
  {
    key: "WR-5",
    title: "PWA precache",
    slug: "done",
    leftPct: 3,
    widthPct: 26,
    dateRange: "10–12",
  },
  {
    key: "WR-6",
    title: "Timeline drag",
    slug: "in-progress",
    leftPct: 21,
    widthPct: 48,
    dateRange: "12–16",
    active: true,
  },
  {
    key: "WR-3",
    title: "Launch section",
    slug: "in-progress",
    leftPct: 32,
    widthPct: 29,
    dateRange: "13–15",
  },
  {
    key: "WR-1",
    title: "Homepage copy",
    slug: "to-do",
    leftPct: 44,
    widthPct: 34,
    dateRange: "14–17",
  },
  {
    key: "WR-4",
    title: "Docs search",
    slug: "in-review",
    leftPct: 62,
    widthPct: 34,
    dateRange: "16–19",
  },
];

const TIMELINE_BAR_STYLES: Record<TimelineTask["slug"], string> = {
  done: "bg-emerald-500/85 text-white dark:bg-emerald-400/85 dark:text-neutral-950",
  "in-progress":
    "bg-[#3E77FD] text-white dark:bg-[#6691F5] dark:text-neutral-950",
  "to-do":
    "bg-neutral-700/85 text-white dark:bg-neutral-300/90 dark:text-neutral-950",
  "in-review":
    "bg-amber-500/90 text-neutral-950 dark:bg-amber-400/90 dark:text-neutral-950",
};

/**
 * 4. Gantt-Style Timeline View Mockup — horizontal day axis, status-colored bars,
 * resize handles, and a brand-blue Today marker line.
 */
export function TimelineViewMockup() {
  return (
    <MockupWindow
      activeSurface="Timeline"
      rightSlot={
        <span className="hidden rounded border border-[var(--landing-accent)]/35 bg-[var(--landing-accent-soft)] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[var(--landing-accent)] sm:inline">
          Today
        </span>
      }
    >
      {/* Axis Header */}
      <div className="flex border-b border-border/70 bg-muted/35">
        <div className="w-[106px] shrink-0 border-r border-border/70 px-3 py-1.5 font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase sm:w-[132px]">
          Dated tasks
        </div>
        <div className="grid flex-1 grid-cols-10">
          {TIMELINE_DAYS.map((day) => {
            const isToday = day === 14;
            return (
              <div
                key={day}
                className={clsx(
                  "border-r border-border/40 py-1.5 text-center font-mono text-[9.5px] last:border-r-0",
                  isToday
                    ? "bg-[var(--landing-accent-soft)] font-semibold text-[var(--landing-accent)]"
                    : "text-muted-foreground",
                )}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>

      {/* Gantt Rows + Vertical Today Line */}
      <div className="relative divide-y divide-border/55 bg-card">
        {TIMELINE_TASKS.map((task) => (
          <div key={task.key} className="flex items-center">
            {/* Left Task Label */}
            <div className="flex w-[106px] shrink-0 items-center gap-1.5 border-r border-border/70 px-2.5 py-2.5 sm:w-[132px] sm:px-3">
              <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground">
                {task.key}
              </span>
              <span className="truncate text-[11px] font-medium text-foreground">
                {task.title}
              </span>
            </div>

            {/* Right Day Track */}
            <div className="relative h-9 flex-1">
              {/* Day grid hairlines */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-10">
                {TIMELINE_DAYS.map((day) => (
                  <div
                    key={day}
                    className={clsx(
                      "border-r border-border/35 last:border-r-0",
                      day === 14 && "bg-[var(--landing-accent-soft)]/35",
                    )}
                  />
                ))}
              </div>

              {/* Status-colored Gantt bar */}
              <div
                style={{
                  left: `${task.leftPct}%`,
                  width: `${task.widthPct}%`,
                }}
                className={clsx(
                  "absolute top-1/2 z-10 flex h-5.5 -translate-y-1/2 items-center justify-between gap-1 rounded-[6px] px-2 text-[9.5px] font-medium shadow-2xs",
                  TIMELINE_BAR_STYLES[task.slug],
                  task.active &&
                    "ring-2 ring-[var(--landing-accent)]/35 ring-offset-1 ring-offset-card",
                )}
              >
                {task.active && (
                  <span className="h-2.5 w-[2px] shrink-0 rounded-full bg-white/80 dark:bg-neutral-950/70" />
                )}
                <span className="truncate font-mono text-[9px]">
                  {task.key}
                  <span className="hidden sm:inline"> · {task.dateRange}</span>
                </span>
                {task.active && (
                  <span className="h-2.5 w-[2px] shrink-0 rounded-full bg-white/80 dark:bg-neutral-950/70" />
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Continuous Vertical Today Line positioned on day 14 (45% across 10-day axis) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-[106px] right-0 z-20 sm:left-[132px]"
        >
          <div className="relative h-full w-full">
            <div className="absolute top-0 bottom-0 left-[45%] w-[1.5px] -translate-x-1/2 bg-[var(--landing-accent)]">
              <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[var(--landing-accent)] ring-2 ring-card" />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-[#3E77FD] dark:bg-[#6691F5]" />
            In Progress
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-amber-500" />
            Review
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Done
          </span>
        </span>
        <span className="hidden sm:inline">Drag bar edges to resize</span>
      </div>
    </MockupWindow>
  );
}

/**
 * 5. Search (`/`) + Filter (`f`) Mockup — instant query + active label/column filter popover.
 */
export function SearchFilterMockup() {
  return (
    <MockupWindow
      rightSlot={
        <span className="font-mono text-[9.5px] text-muted-foreground">
          2 of 7 tasks
        </span>
      }
    >
      {/* Active Search & Filter Toolbar */}
      <div className="flex items-center gap-2 border-b border-border/70 bg-muted/20 px-3 py-2.5 sm:px-3.5">
        {/* Focused Search Input with `/` keycap */}
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-[var(--landing-accent)]/55 bg-background px-2.5 py-1.5 ring-2 ring-[var(--landing-accent)]/12">
          <span className="flex min-w-0 items-center gap-2">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              className="size-3.5 shrink-0 text-[var(--landing-accent)]"
            >
              <circle
                cx="7"
                cy="7"
                r="4.5"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="m10.5 10.5 3 3"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <span className="truncate font-mono text-[11.5px] text-foreground">
              timeline
              <span className="ml-[1px] inline-block h-3.5 w-[1.5px] align-middle bg-[var(--landing-accent)]" />
            </span>
          </span>
          <Keycap size="sm" className="h-4.5 min-w-4.5 px-1 text-[10px]">
            /
          </Keycap>
        </div>

        {/* Active Filter Toggle with `f` keycap */}
        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--landing-accent)]/45 bg-[var(--landing-accent-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--landing-accent)]">
          <span>Filter</span>
          <span className="inline-flex size-4 items-center justify-center rounded-full bg-[var(--landing-accent)] font-mono text-[9.5px] font-semibold text-white">
            2
          </span>
          <Keycap size="sm" className="h-4.5 min-w-4.5 px-1 text-[10px]">
            f
          </Keycap>
        </div>
      </div>

      {/* Active Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 bg-card px-3 py-2 sm:px-3.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--landing-accent)]/30 bg-[var(--landing-accent-soft)]/80 px-2 py-0.5 text-[10px] font-medium text-foreground">
          <StatusDot slug="in-progress" />
          <span>Column: In Progress</span>
          <span className="text-muted-foreground">&times;</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-700 dark:text-violet-300">
          <span className="size-1.5 rounded-full bg-violet-500" />
          <span>Label: Timeline</span>
          <span className="opacity-70">&times;</span>
        </span>
      </div>

      {/* Filtered Results + Filter Popover Split */}
      <div className="grid grid-cols-1 gap-3 bg-muted/20 p-3 sm:grid-cols-12 sm:p-3.5">
        {/* Matched Tasks */}
        <div className="flex flex-col gap-2 sm:col-span-7">
          <div className="rounded-lg border border-[var(--landing-accent)]/35 bg-card p-2.5 shadow-2xs">
            <div className="mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                <StatusDot slug="in-progress" />
                WR-6
              </span>
              <PriorityBars level="high" />
            </div>
            <p className="text-[12px] leading-snug font-medium text-foreground">
              Refine{" "}
              <mark className="rounded bg-[var(--landing-accent)]/15 px-0.5 text-[var(--landing-accent)] dark:bg-[var(--landing-accent)]/25">
                timeline
              </mark>{" "}
              bar drag
            </p>
            <div className="mt-2 flex items-center justify-between">
              <LabelPill name="Timeline" tone="violet" />
              <span className="font-mono text-[9.5px] text-muted-foreground">
                May 12 – 16
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-border/80 bg-card p-2.5 shadow-2xs">
            <div className="mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                <StatusDot slug="in-progress" />
                WR-9
              </span>
              <PriorityBars level="medium" />
            </div>
            <p className="text-[12px] leading-snug font-medium text-foreground">
              Polish{" "}
              <mark className="rounded bg-[var(--landing-accent)]/15 px-0.5 text-[var(--landing-accent)] dark:bg-[var(--landing-accent)]/25">
                timeline
              </mark>{" "}
              today line
            </p>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <LabelPill name="Timeline" tone="violet" />
                <LabelPill name="UI" tone="emerald" />
              </div>
              <span className="font-mono text-[9.5px] text-muted-foreground">
                May 15
              </span>
            </div>
          </div>
        </div>

        {/* Compact Filter Popover Card */}
        <div className="rounded-xl border border-[var(--landing-rail-strong)] bg-popover p-2.5 shadow-sm sm:col-span-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase">
              Column
            </span>
            <span className="font-mono text-[9px] text-[var(--landing-accent)]">
              Clear
            </span>
          </div>
          <div className="space-y-1 text-[11px]">
            <div className="flex items-center justify-between rounded-md bg-[var(--landing-accent-soft)]/70 px-1.5 py-1 font-medium text-foreground">
              <span className="flex items-center gap-1.5">
                <span className="flex size-3 items-center justify-center rounded-[3px] bg-[var(--landing-accent)] text-white">
                  <svg viewBox="0 0 10 10" fill="none" className="size-2.5">
                    <path
                      d="m2.2 5.2 1.8 1.8 3.8-4"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                In Progress
              </span>
              <span className="font-mono text-[9.5px] text-muted-foreground">
                2
              </span>
            </div>
            <div className="flex items-center justify-between px-1.5 py-0.5 text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] border border-border" />
                To Do
              </span>
              <span className="font-mono text-[9.5px]">2</span>
            </div>
          </div>

          <div className="mt-2.5 mb-1.5 border-t border-border/60 pt-2 font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase">
            Labels
          </div>
          <div className="space-y-1 text-[11px]">
            <div className="flex items-center gap-1.5 rounded-md bg-violet-500/10 px-1.5 py-1 font-medium text-foreground">
              <span className="size-2 rounded-full bg-violet-500" />
              <span>Timeline</span>
            </div>
            <div className="flex items-center gap-1.5 px-1.5 py-0.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-blue-500/75" />
              <span>Frontend</span>
            </div>
            <div className="flex items-center gap-1.5 px-1.5 py-0.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-amber-500/75" />
              <span>Design</span>
            </div>
          </div>
        </div>
      </div>
    </MockupWindow>
  );
}

const WORK_SURFACE_TABS: readonly FeatureShowcaseTab[] = [
  {
    id: "board",
    title: "Kanban board",
    description:
      "Organize tasks across customizable columns with human task keys like WR-1, colored project labels, and drag-and-drop ordering.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <rect
          x="1.75"
          y="2.25"
          width="3.5"
          height="11.5"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <rect
          x="6.25"
          y="2.25"
          width="3.5"
          height="8.5"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <rect
          x="10.75"
          y="2.25"
          width="3.5"
          height="6"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's Kanban board showing Website relaunch columns with WR-1 task keys and an elevated dragged card",
    mockup: <KanbanBoardMockup />,
  },
  {
    id: "list",
    title: "List view",
    description:
      "Scan every task grouped by column with priority, labels, and due dates aligned in crisp rows for fast triage.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <path
          d="M5.5 4h8M5.5 8h8M5.5 12h8"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="2.75" cy="4" r="0.9" fill="currentColor" />
        <circle cx="2.75" cy="8" r="0.9" fill="currentColor" />
        <circle cx="2.75" cy="12" r="0.9" fill="currentColor" />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's grouped List view showing Website relaunch tasks organized by column",
    mockup: <ListViewMockup />,
  },
  {
    id: "calendar",
    title: "Calendar view",
    description:
      "See due dates and multi-day task spans plotted across a clean month grid so upcoming deadlines stay in view.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <rect
          x="2"
          y="3"
          width="12"
          height="11"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M2 6.5h12M5.25 1.75v2.25M10.75 1.75v2.25"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's month Calendar grid displaying multi-day and single-day task spans with today highlighted",
    mockup: <CalendarViewMockup />,
  },
  {
    id: "timeline",
    title: "Timeline view",
    description:
      "Schedule dated tasks as status-colored Gantt bars along a horizontal day axis — drag bar edges to reschedule or resize.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <path
          d="M2.5 4.5h6M5.5 8h7M4 11.5h5.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M10.5 2.5v11"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeDasharray="1.5 2"
          strokeLinecap="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's Gantt-style Timeline view with status-colored task bars and a vertical today line",
    mockup: <TimelineViewMockup />,
  },
  {
    id: "search-filter",
    title: "Search & filter",
    description:
      "Press / to search tasks by title or task key, and f to filter by column, priority, or project labels in milliseconds.",
    keycaps: ["/", "f"],
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" />
        <path
          d="m10.5 10.5 3 3"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's instant Search and Filter controls using the slash and f keyboard shortcuts",
    mockup: <SearchFilterMockup />,
  },
];

export interface WorkSurfacesShowcaseProps {
  headingId?: string;
}

/**
 * Interactive Showcase 1 island — Work Surfaces (`#features`).
 */
export function WorkSurfacesShowcase({
  headingId = "work-surfaces-heading",
}: WorkSurfacesShowcaseProps) {
  return (
    <FeatureShowcase
      eyebrow="Work surfaces"
      heading="Four ways to view every project."
      headingId={headingId}
      subtitle="Switch between Kanban columns, a grouped list, a month calendar, and a Gantt-style timeline — all backed by the same local tasks."
      direction="media-right"
      canvasTone="sky"
      tabs={WORK_SURFACE_TABS}
      tablistLabel="Nanoboard work surfaces"
    />
  );
}
