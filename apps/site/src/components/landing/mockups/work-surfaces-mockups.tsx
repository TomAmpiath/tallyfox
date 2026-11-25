import type { ReactNode } from "react";
import { clsx } from "clsx";
import {
  Archive,
  Calendar,
  CalendarClock,
  ChartGantt,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Circle,
  CircleDot,
  List,
  ListFilter,
  PanelLeft,
  Plus,
  ScanSearch,
  Search,
  SquareCheck,
  SquareCheckBig,
  SquareKanban,
  X,
} from "lucide-react";
import {
  FeatureShowcase,
  type FeatureShowcaseTab,
} from "@/components/landing/feature-showcase";
import { Keycap } from "@/components/landing/keycap";

/* -------------------------------------------------------------------------- */
/* Exact visual primitives mirrored from apps/web                             */
/* -------------------------------------------------------------------------- */

type ColumnSlug = "to-do" | "in-progress" | "in-review" | "done";
type Priority = "urgent" | "high" | "medium" | "low";
type SurfaceKey = "board" | "calendar" | "list" | "timeline";

/** Mirrors apps/web/src/components/calendar/calendar-task-bar.tsx STATUS_CLASSES */
const CALENDAR_STATUS_CLASSES: Record<ColumnSlug, string> = {
  "to-do": "border-slate-500/35 bg-slate-500/15",
  "in-progress": "border-blue-500/35 bg-blue-500/15",
  "in-review": "border-amber-500/40 bg-amber-500/15",
  done: "border-emerald-500/35 bg-emerald-500/15",
};

/** Mirrors apps/web/src/lib/column.tsx getColumnIcon */
function ColumnIcon({
  slug,
  className = "size-3.5",
}: {
  slug: ColumnSlug;
  className?: string;
}) {
  switch (slug) {
    case "to-do":
      return (
        <Circle
          className={clsx(className, "shrink-0 text-muted-foreground")}
          aria-hidden="true"
        />
      );
    case "in-progress":
      return (
        <CircleDot
          className={clsx(
            className,
            "shrink-0 text-yellow-500 dark:text-yellow-400",
          )}
          aria-hidden="true"
        />
      );
    case "in-review":
      return (
        <ScanSearch
          className={clsx(
            className,
            "shrink-0 text-blue-500 dark:text-blue-400",
          )}
          aria-hidden="true"
        />
      );
    case "done":
      return (
        <CheckCircle2
          className={clsx(
            className,
            "shrink-0 text-green-500 dark:text-green-400",
          )}
          aria-hidden="true"
        />
      );
  }
}

/** Exact SVG paths from apps/web/src/icons/priority-*.tsx */
function PriorityIcon({
  priority,
  className = "size-3.5",
}: {
  priority: Priority;
  className?: string;
}) {
  if (priority === "urgent") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className={clsx(className, "shrink-0 text-destructive")}
      >
        <path
          fill="currentColor"
          d="M11.12 2A2.88 2.88 0 0 1 14 4.88v6.24A2.88 2.88 0 0 1 11.12 14H4.88A2.88 2.88 0 0 1 2 11.12V4.88A2.88 2.88 0 0 1 4.88 2zm-3.24 8a.6.6 0 0 0 0 1.2h.006a.6.6 0 1 0 0-1.2zm0-5.12a.6.6 0 0 0-.6.6v2.56a.6.6 0 0 0 1.2 0V5.48a.6.6 0 0 0-.6-.6"
        />
      </svg>
    );
  }

  if (priority === "high") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className={clsx(
          className,
          "shrink-0 text-amber-700 dark:text-amber-400",
        )}
      >
        <path
          fill="currentColor"
          d="M2.75 10.251a1.25 1.25 0 1 1 2.5 0v2.5a1.25 1.25 0 0 1-2.5 0zM6.75 6.75a1.25 1.25 0 1 1 2.5 0v6a1.25 1.25 0 1 1-2.5 0zM10.75 3.251a1.25 1.25 0 1 1 2.5 0v9.5a1.25 1.25 0 0 1-2.5 0z"
        />
      </svg>
    );
  }

  if (priority === "medium") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className={clsx(
          className,
          "shrink-0 text-amber-700/80 dark:text-amber-400/80",
        )}
      >
        <path
          fill="currentColor"
          d="M2.75 10.251a1.25 1.25 0 1 1 2.5 0v2.5a1.25 1.25 0 0 1-2.5 0zM6.75 6.75a1.25 1.25 0 1 1 2.5 0v6a1.25 1.25 0 1 1-2.5 0z"
        />
        <path
          fill="currentColor"
          opacity="0.28"
          d="M10.75 3.251a1.25 1.25 0 1 1 2.5 0v9.5a1.25 1.25 0 0 1-2.5 0z"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={clsx(
        className,
        "shrink-0 text-blue-700/85 dark:text-blue-400",
      )}
    >
      <path
        fill="currentColor"
        d="M3 10.25a1.25 1.25 0 1 1 2.5 0v2.5a1.25 1.25 0 1 1-2.5 0z"
      />
      <path
        fill="currentColor"
        opacity="0.28"
        d="M7 6.75a1.25 1.25 0 1 1 2.5 0v6a1.25 1.25 0 1 1-2.5 0zM10.75 3.251a1.25 1.25 0 1 1 2.5 0v9.5a1.25 1.25 0 1 1-2.5 0z"
      />
    </svg>
  );
}

const PRIORITY_TEXT: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

interface MockLabel {
  name: string;
  color: string;
}

/** Mirrors apps/web/src/components/task/task-labels.tsx */
function BoardTaskLabels({ labels }: { labels: readonly MockLabel[] }) {
  return (
    <div className="flex min-w-0 flex-wrap gap-x-2 gap-y-0.5">
      {labels.map((label) => (
        <span
          key={label.name}
          className="flex max-w-full min-w-0 items-center gap-1 text-[9.5px] font-medium text-foreground/85"
        >
          <span
            aria-hidden="true"
            className="inline-block size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: label.color }}
          />
          <span className="truncate">{label.name}</span>
        </span>
      ))}
    </div>
  );
}

/**
 * Mirrors apps/web/src/components/common/project-layout.tsx header:
 * SidebarTrigger + Breadcrumb (`Website relaunch › Backlog ⌄`) on left,
 * icon-only view switcher (`SquareKanban`, `Calendar`, `List`, `ChartGantt`)
 * with `bg-brand-100 dark:bg-brand-900` active state on right.
 */
function RealProjectWindow({
  activeView,
  children,
}: {
  activeView: SurfaceKey;
  children: ReactNode;
}) {
  const views: ReadonlyArray<{ key: SurfaceKey; icon: typeof SquareKanban }> = [
    { key: "board", icon: SquareKanban },
    { key: "calendar", icon: Calendar },
    { key: "list", icon: List },
    { key: "timeline", icon: ChartGantt },
  ];

  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-xl border border-border/90 bg-background shadow-[0_18px_44px_-22px_rgba(23,78,207,0.22),0_2px_10px_-2px_rgba(15,23,42,0.08)] select-none dark:border-white/12 dark:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.82)]"
    >
      {/* Real ProjectLayout Header */}
      <div className="flex h-10 items-center justify-between gap-2 border-b border-border/80 bg-background px-3">
        <div className="flex min-w-0 items-center gap-1.5 text-xs">
          <span className="inline-flex size-5.5 shrink-0 items-center justify-center rounded-md text-muted-foreground">
            <PanelLeft className="size-3.5" />
          </span>
          <span className="h-3.5 w-px bg-border/80" />
          <span className="truncate text-[11px] font-semibold text-card-foreground">
            Website relaunch
          </span>
          <ChevronRight className="size-3 shrink-0 text-muted-foreground/60" />
          <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium text-foreground">
            Backlog
            <ChevronsUpDown className="size-2.5 text-foreground/65" />
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {views.map((view) => {
            const Icon = view.icon;
            const isActive = view.key === activeView;
            return (
              <span
                key={view.key}
                className={clsx(
                  "flex h-6 items-center justify-center rounded-md px-2 transition-colors",
                  isActive
                    ? "bg-brand-100 text-sidebar-accent-foreground dark:bg-brand-900"
                    : "text-muted-foreground",
                )}
              >
                <Icon className="size-3" />
              </span>
            );
          })}
        </div>
      </div>

      {children}
    </div>
  );
}

/** Mirrors apps/web/src/components/kanban-board/column.tsx TaskCardView */
function RealTaskCard({
  taskKey,
  title,
  labels,
  priority,
  due,
  dueSoon = false,
  checklist,
  isFinal = false,
  elevated = false,
}: {
  taskKey: string;
  title: string;
  labels?: readonly MockLabel[];
  priority: Priority;
  due?: string;
  dueSoon?: boolean;
  checklist?: string;
  isFinal?: boolean;
  elevated?: boolean;
}) {
  return (
    <div
      className={clsx(
        "rounded-lg border p-2.5 transition-colors",
        isFinal
          ? "border-border/75 bg-background/60"
          : "border-border/80 bg-card shadow-sm/5",
        elevated &&
          "relative z-10 rotate-[0.8deg] scale-[1.02] border-ring/40 shadow-lg ring-2 ring-ring/35",
      )}
    >
      <div className="mb-1.5 text-[10px] font-medium text-muted-foreground/90">
        {taskKey}
      </div>
      <div
        className={clsx(
          "text-[12px] leading-4 font-medium",
          isFinal ? "text-muted-foreground" : "text-foreground/95",
          (!isFinal || checklist) && "mb-2",
        )}
      >
        {title}
      </div>

      {!isFinal && labels && labels.length > 0 && (
        <div className="mb-2">
          <BoardTaskLabels labels={labels} />
        </div>
      )}

      {(!isFinal || checklist) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {!isFinal && (
            <span
              className={clsx(
                "inline-flex h-5 items-center gap-1 rounded-md border px-1.5 text-[10px] font-medium",
                priority === "urgent"
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-border bg-background text-foreground/90",
              )}
            >
              <PriorityIcon priority={priority} className="size-3" />
              <span>{PRIORITY_TEXT[priority]}</span>
            </span>
          )}
          {!isFinal && due && (
            <span
              className={clsx(
                "inline-flex h-4 items-center gap-1 text-[9.5px]",
                dueSoon
                  ? "font-medium text-amber-700 dark:text-amber-400"
                  : "text-muted-foreground",
              )}
            >
              {dueSoon ? (
                <CalendarClock className="size-2.5" />
              ) : (
                <Calendar className="size-2.5" />
              )}
              <span>{due}</span>
            </span>
          )}
          {checklist && (
            <span className="inline-flex h-4 items-center gap-0.5 text-[9.5px] tabular-nums text-muted-foreground">
              <SquareCheckBig className="size-2.5" />
              <span>{checklist}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Kanban Board Mockup — mirrors kanban-board.tsx + column.tsx             */
/* -------------------------------------------------------------------------- */

function KanbanBoardMockup() {
  return (
    <RealProjectWindow activeView="board">
      {/* Real Kanban toolbar: Search, Filter, Task count */}
      <div className="flex items-center gap-2 border-b border-border/80 bg-background px-3 py-1.5">
        <span className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground">
          <Search className="size-3.5" />
        </span>
        <span className="inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-muted-foreground">
          <ListFilter className="size-3.5" />
          <span>Filter</span>
        </span>
        <span className="ml-auto text-[10.5px] tabular-nums text-muted-foreground">
          7 tasks
        </span>
      </div>

      {/* Real columns (`rounded-xl bg-muted/50 p-2`) */}
      <div className="grid grid-cols-1 gap-2.5 bg-background p-3 sm:grid-cols-3">
        {/* To Do */}
        <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-2">
          <div className="flex items-center justify-between gap-1 px-1 py-0.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <ColumnIcon slug="to-do" />
              <span className="truncate text-[11.5px] font-medium text-foreground/95">
                To Do
              </span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                2
              </span>
            </div>
            <Plus className="size-3.5 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <RealTaskCard
              taskKey="WR-1"
              title="Draft launch changelog"
              labels={[
                { name: "Copy", color: "#3b82f6" },
                { name: "Landing", color: "#8b5cf6" },
              ]}
              priority="medium"
              due="May 14"
            />
            <RealTaskCard
              taskKey="WR-2"
              title="Verify PWA precache budget"
              labels={[{ name: "Perf", color: "#f59e0b" }]}
              priority="low"
              checklist="2/3"
            />
          </div>
        </div>

        {/* In Progress */}
        <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-2">
          <div className="flex items-center justify-between gap-1 px-1 py-0.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <ColumnIcon slug="in-progress" />
              <span className="truncate text-[11.5px] font-medium text-foreground/95">
                In Progress
              </span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                2
              </span>
            </div>
            <Plus className="size-3.5 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <RealTaskCard
              taskKey="WR-3"
              title="Ship landing hero & showcases"
              labels={[
                { name: "Frontend", color: "#3b82f6" },
                { name: "UI", color: "#10b981" },
              ]}
              priority="high"
              due="Today"
              dueSoon
              elevated
            />
            <RealTaskCard
              taskKey="WR-4"
              title="Tune dark mode contrast"
              labels={[{ name: "Theme", color: "#8b5cf6" }]}
              priority="medium"
              checklist="3/4"
            />
          </div>
        </div>

        {/* Done (isFinal with Archive sweep button) */}
        <div className="hidden flex-col gap-2 rounded-xl bg-muted/50 p-2 sm:flex">
          <div className="flex items-center justify-between gap-1 px-1 py-0.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <ColumnIcon slug="done" />
              <span className="truncate text-[11.5px] font-medium text-foreground/95">
                Done
              </span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                3
              </span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Archive className="size-3.5" />
              <Plus className="size-3.5" />
            </div>
          </div>
          <div className="space-y-2">
            <RealTaskCard
              taskKey="WR-5"
              title="Add Kaneo task transfer"
              priority="medium"
              isFinal
            />
            <RealTaskCard
              taskKey="WR-6"
              title="Seed demo workspace"
              priority="low"
              checklist="4/4"
              isFinal
            />
          </div>
        </div>
      </div>
    </RealProjectWindow>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. List View Mockup — mirrors routes/_app/project/$projectId/list.tsx      */
/* -------------------------------------------------------------------------- */

function ListViewMockup() {
  const groups: ReadonlyArray<{
    slug: ColumnSlug;
    name: string;
    tasks: ReadonlyArray<{
      key: string;
      title: string;
      priority: Priority;
      labels: readonly MockLabel[];
      checklist?: string;
      due?: string;
      overdue?: boolean;
    }>;
  }> = [
    {
      slug: "in-progress",
      name: "In Progress",
      tasks: [
        {
          key: "WR-3",
          title: "Ship landing hero & showcases",
          priority: "high",
          labels: [{ name: "Frontend", color: "#3b82f6" }],
          due: "Today",
        },
        {
          key: "WR-4",
          title: "Tune dark mode contrast",
          priority: "medium",
          labels: [{ name: "Theme", color: "#8b5cf6" }],
          checklist: "3/4",
          due: "In 2d",
        },
      ],
    },
    {
      slug: "in-review",
      name: "In Review",
      tasks: [
        {
          key: "WR-7",
          title: "Audit keyboard shortcuts & ARIA",
          priority: "urgent",
          labels: [{ name: "A11y", color: "#10b981" }],
          due: "Yesterday",
          overdue: true,
        },
      ],
    },
    {
      slug: "to-do",
      name: "To Do",
      tasks: [
        {
          key: "WR-1",
          title: "Draft launch changelog",
          priority: "medium",
          labels: [{ name: "Copy", color: "#3b82f6" }],
          due: "May 14",
        },
        {
          key: "WR-2",
          title: "Verify PWA precache budget",
          priority: "low",
          labels: [{ name: "Perf", color: "#f59e0b" }],
          checklist: "2/3",
        },
      ],
    },
  ];

  return (
    <RealProjectWindow activeView="list">
      <div className="divide-y divide-border/50 bg-muted/20">
        {groups.map((group) => (
          <div key={group.slug}>
            {/* Real list column header */}
            <div className="flex items-center justify-between border-b border-border/50 bg-muted/60 px-3 py-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <ChevronRight className="size-3.5 rotate-90 text-muted-foreground" />
                <ColumnIcon slug={group.slug} />
                <span>{group.name}</span>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {group.tasks.length}
                </span>
              </div>
              <Plus className="size-3.5 text-muted-foreground" />
            </div>

            {/* Real list rows (`h-9 px-3 border-b border-border/50`) */}
            <div className="bg-background">
              {group.tasks.map((task) => (
                <div
                  key={task.key}
                  className="flex h-9 items-center gap-2.5 border-b border-border/50 px-3 last:border-0"
                >
                  <PriorityIcon priority={task.priority} className="size-3.5" />
                  <span className="w-10 shrink-0 font-mono text-[10.5px] text-muted-foreground">
                    {task.key}
                  </span>
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="truncate text-xs text-foreground">
                      {task.title}
                    </span>
                    {task.checklist && (
                      <span className="hidden shrink-0 items-center gap-0.5 text-[10px] tabular-nums text-muted-foreground sm:inline-flex">
                        <SquareCheck className="size-2.5" />
                        {task.checklist}
                      </span>
                    )}
                  </div>
                  <div className="hidden shrink-0 items-center gap-1 sm:flex">
                    {task.labels.map((label) => (
                      <span
                        key={label.name}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-[10px] text-foreground"
                      >
                        <span
                          className="size-1.5 rounded-full"
                          style={{ backgroundColor: label.color }}
                        />
                        {label.name}
                      </span>
                    ))}
                  </div>
                  {task.due && (
                    <span
                      className={clsx(
                        "w-14 shrink-0 text-right text-[10.5px]",
                        task.overdue
                          ? "font-medium text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      {task.due}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </RealProjectWindow>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Calendar View Mockup — mirrors calendar-toolbar + month-grid + task-bar */
/* -------------------------------------------------------------------------- */

function CalendarViewMockup() {
  const weekdays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const weeks = [
    {
      days: [4, 5, 6, 7, 8, 9, 10],
      bars: [
        {
          title: "Seed demo workspace",
          slug: "done" as ColumnSlug,
          colStart: 1,
          colEnd: 4,
          lane: 2,
        },
        {
          title: "Add Kaneo task transfer",
          slug: "done" as ColumnSlug,
          colStart: 3,
          colEnd: 6,
          lane: 3,
        },
      ],
    },
    {
      days: [11, 12, 13, 14, 15, 16, 17],
      bars: [
        {
          title: "Ship landing hero & showcases",
          slug: "in-progress" as ColumnSlug,
          colStart: 1,
          colEnd: 5,
          lane: 2,
        },
        {
          title: "Audit keyboard & ARIA",
          slug: "in-review" as ColumnSlug,
          colStart: 3,
          colEnd: 6,
          lane: 3,
        },
      ],
    },
    {
      days: [18, 19, 20, 21, 22, 23, 24],
      bars: [
        {
          title: "Draft launch changelog",
          slug: "to-do" as ColumnSlug,
          colStart: 1,
          colEnd: 4,
          lane: 2,
        },
        {
          title: "Verify PWA precache",
          slug: "to-do" as ColumnSlug,
          colStart: 4,
          colEnd: 6,
          lane: 2,
        },
      ],
    },
  ];

  return (
    <RealProjectWindow activeView="calendar">
      {/* Real CalendarToolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-background px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">
            Calendar
          </span>
          <span className="text-xs text-muted-foreground">May 2026</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="inline-flex size-5.5 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
            <ChevronLeft className="size-3" />
          </span>
          <span className="inline-flex h-5.5 items-center rounded-md border border-border bg-background px-2 text-[10.5px] font-medium text-foreground">
            Today
          </span>
          <span className="inline-flex size-5.5 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
            <ChevronRight className="size-3" />
          </span>
        </div>
      </div>

      {/* Real MonthGrid weekday header */}
      <div className="grid grid-cols-7 border-b border-border bg-background">
        {weekdays.map((day) => (
          <div
            key={day}
            className="border-r border-border/60 py-1.5 text-center text-[9.5px] font-medium tracking-wide text-muted-foreground uppercase last:border-r-0"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Real MonthGrid weeks with CalendarTaskBar spans */}
      <div className="bg-background">
        {weeks.map((week, weekIdx) => (
          <div
            key={weekIdx}
            className="relative grid min-h-[76px] grid-cols-7 border-b border-border/70 last:border-b-0"
            style={{ gridTemplateRows: "auto repeat(2, min-content) 1fr" }}
          >
            {/* Background day columns (weekend muted/25) */}
            {week.days.map((day, idx) => (
              <div
                key={`bg-${day}`}
                style={{ gridColumn: idx + 1, gridRow: "1 / -1" }}
                className={clsx(
                  "border-r border-border/60 last:border-r-0",
                  idx >= 5 && "bg-muted/25",
                )}
              />
            ))}

            {/* Right-aligned day numbers (today = bg-primary circle) */}
            {week.days.map((day, idx) => (
              <div
                key={`num-${day}`}
                style={{ gridColumn: idx + 1, gridRow: 1 }}
                className="z-10 flex justify-end px-1 py-1"
              >
                <span
                  className={clsx(
                    "flex size-4.5 items-center justify-center rounded-full text-[10px] font-medium tabular-nums",
                    day === 13
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground/85",
                  )}
                >
                  {day}
                </span>
              </div>
            ))}

            {/* Real CalendarTaskBar spans */}
            {week.bars.map((bar) => (
              <div
                key={bar.title}
                style={{
                  gridColumn: `${bar.colStart} / ${bar.colEnd}`,
                  gridRow: bar.lane,
                }}
                className={clsx(
                  "z-10 mx-1 mb-0.5 flex h-5 min-w-0 items-center overflow-hidden rounded-md border px-1.5 text-[10px] leading-none font-medium text-foreground",
                  CALENDAR_STATUS_CLASSES[bar.slug],
                )}
              >
                <span className="truncate">{bar.title}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </RealProjectWindow>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Timeline View Mockup — mirrors timeline-gantt.tsx                       */
/* -------------------------------------------------------------------------- */

function TimelineViewMockup() {
  const days = [
    { weekday: "M", num: 11, weekend: false, today: false },
    { weekday: "T", num: 12, weekend: false, today: false },
    { weekday: "W", num: 13, weekend: false, today: true },
    { weekday: "T", num: 14, weekend: false, today: false },
    { weekday: "F", num: 15, weekend: false, today: false },
    { weekday: "S", num: 16, weekend: true, today: false },
    { weekday: "S", num: 17, weekend: true, today: false },
    { weekday: "M", num: 18, weekend: false, today: false },
  ];

  const rows: ReadonlyArray<{
    key: string;
    title: string;
    slug: ColumnSlug;
    startCol: number; // 0-indexed out of 8
    spanCols: number;
  }> = [
    {
      key: "WR-5",
      title: "Add Kaneo task transfer",
      slug: "done",
      startCol: 0,
      spanCols: 2.5,
    },
    {
      key: "WR-3",
      title: "Ship landing hero",
      slug: "in-progress",
      startCol: 1,
      spanCols: 3.5,
    },
    {
      key: "WR-7",
      title: "Audit keyboard & ARIA",
      slug: "in-review",
      startCol: 2,
      spanCols: 3,
    },
    {
      key: "WR-1",
      title: "Draft launch changelog",
      slug: "to-do",
      startCol: 4,
      spanCols: 3.5,
    },
  ];

  return (
    <RealProjectWindow activeView="timeline">
      {/* Real Timeline toolbar */}
      <div className="flex items-center justify-between border-b border-border/80 bg-background px-3 py-2">
        <span className="text-xs font-semibold text-foreground">Timeline</span>
        <span className="inline-flex h-5.5 items-center rounded-md border border-border bg-background px-2 text-[10.5px] font-medium text-foreground">
          Today
        </span>
      </div>

      {/* Real undated tasks info strip */}
      <div className="border-b border-border/60 bg-muted/30 px-3 py-1 text-[10px] text-muted-foreground">
        2 undated tasks aren&apos;t shown &middot;{" "}
        <span className="font-medium underline underline-offset-2">
          View on board
        </span>
      </div>

      {/* Real two-row sticky header (Month row + Day row) */}
      <div className="bg-background">
        <div className="grid grid-cols-[136px_1fr] border-b border-border sm:grid-cols-[164px_1fr]">
          <div className="border-r border-border" />
          <div className="px-2 py-1 text-[10px] font-medium text-foreground">
            May 2026
          </div>
        </div>

        <div className="grid grid-cols-[136px_1fr] border-b border-border sm:grid-cols-[164px_1fr]">
          <div className="flex items-end border-r border-border px-2.5 pb-1">
            <span className="text-[9.5px] font-medium tracking-wide text-muted-foreground uppercase">
              Task
            </span>
          </div>
          <div className="grid grid-cols-8">
            {days.map((d) => (
              <div
                key={d.num}
                className={clsx(
                  "flex flex-col items-center justify-center border-r border-border/50 py-1 last:border-r-0",
                  d.weekend && "bg-muted/40",
                  d.today && "bg-primary/10",
                )}
              >
                <span className="text-[8.5px] leading-none font-medium text-muted-foreground uppercase">
                  {d.weekday}
                </span>
                <span
                  className={clsx(
                    "text-[10px] leading-tight tabular-nums",
                    d.today ? "font-bold text-primary" : "text-foreground",
                  )}
                >
                  {d.num}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Real Timeline rows: sidebar status strip + key + title | chart bars */}
        <div className="relative">
          {rows.map((row) => (
            <div
              key={row.key}
              className="grid h-9 grid-cols-[136px_1fr] border-b border-border/60 last:border-b-0 sm:grid-cols-[164px_1fr]"
            >
              {/* Left sticky task cell */}
              <div className="flex min-w-0 items-center gap-1.5 border-r border-border bg-background px-2.5">
                <span
                  className={clsx(
                    "h-5 w-1.5 shrink-0 rounded-full border",
                    CALENDAR_STATUS_CLASSES[row.slug],
                  )}
                />
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {row.key}
                </span>
                <span className="min-w-0 flex-1 truncate text-[11px] text-foreground">
                  {row.title}
                </span>
              </div>

              {/* Right Gantt chart track */}
              <div className="relative grid grid-cols-8">
                {days.map((d) => (
                  <div
                    key={d.num}
                    className={clsx(
                      "h-full border-r border-border/40 last:border-r-0",
                      d.weekend && "bg-muted/30",
                      d.today && "bg-primary/10",
                    )}
                  />
                ))}

                {/* Draggable Gantt bar using exact getCalendarTaskStatusClass */}
                <div
                  style={{
                    left: `${(row.startCol / 8) * 100}%`,
                    width: `${(row.spanCols / 8) * 100}%`,
                  }}
                  className={clsx(
                    "absolute top-1.5 bottom-1.5 flex items-center overflow-hidden rounded-md border px-2 text-[10px] leading-none font-medium text-foreground",
                    CALENDAR_STATUS_CLASSES[row.slug],
                  )}
                >
                  <span className="truncate">{row.title}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </RealProjectWindow>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Search (`/`) & Filter (`f`) — mirrors board-search + active-filters-bar */
/* -------------------------------------------------------------------------- */

function SearchFilterMockup() {
  return (
    <RealProjectWindow activeView="board">
      {/* Real expanded BoardSearch + BoardFilterMenu + BoardTaskCount */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/80 bg-background px-3 py-1.5">
        <div className="relative flex w-40 items-center sm:w-48">
          <Search className="pointer-events-none absolute top-1/2 left-2 size-3 -translate-y-1/2 text-muted-foreground" />
          <div className="flex h-6.5 w-full items-center rounded-md border border-input bg-background pr-6 pl-7 text-[11.5px] text-foreground">
            <span>landing</span>
            <span className="ml-0.5 inline-block h-3 w-[1.5px] bg-[var(--landing-accent)]" />
          </div>
          <X className="pointer-events-none absolute top-1/2 right-2 size-3 -translate-y-1/2 text-muted-foreground" />
        </div>

        <span className="inline-flex h-6.5 items-center gap-1.5 rounded-md border border-border bg-accent/60 px-2 text-[11px] font-medium text-foreground">
          <ListFilter className="size-3" />
          <span>Filter</span>
          <span className="rounded bg-brand-100 px-1 font-mono text-[9.5px] font-semibold text-brand-900 dark:bg-brand-900 dark:text-brand-100">
            2
          </span>
        </span>

        <span className="ml-auto text-[10.5px] tabular-nums text-muted-foreground">
          2 of 7 tasks
        </span>
      </div>

      {/* Real BoardActiveFiltersBar */}
      <div className="flex items-center justify-between gap-2 bg-background px-3 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-border bg-background px-1.5 text-[10.5px] text-foreground">
            <span>
              <span className="text-muted-foreground">Search: </span>
              landing
            </span>
            <X className="size-3 text-muted-foreground" />
          </span>
          <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-border bg-background px-1.5 text-[10.5px] text-foreground">
            <span>Frontend</span>
            <X className="size-3 text-muted-foreground" />
          </span>
          <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-border bg-background px-1.5 text-[10.5px] text-foreground">
            <span>High</span>
            <X className="size-3 text-muted-foreground" />
          </span>
        </div>
        <span className="shrink-0 text-[10.5px] font-medium text-muted-foreground">
          Clear all
        </span>
      </div>

      {/* Filtered columns with real TaskCardView */}
      <div className="grid grid-cols-1 gap-2.5 bg-background p-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-2">
          <div className="flex items-center justify-between px-1 py-0.5">
            <div className="flex items-center gap-1.5">
              <ColumnIcon slug="in-progress" />
              <span className="text-[11.5px] font-medium text-foreground/95">
                In Progress
              </span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                1
              </span>
            </div>
            <Plus className="size-3.5 text-muted-foreground" />
          </div>
          <RealTaskCard
            taskKey="WR-3"
            title="Ship landing hero & showcases"
            labels={[
              { name: "Frontend", color: "#3b82f6" },
              { name: "UI", color: "#10b981" },
            ]}
            priority="high"
            due="Today"
            dueSoon
          />
        </div>

        <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-2">
          <div className="flex items-center justify-between px-1 py-0.5">
            <div className="flex items-center gap-1.5">
              <ColumnIcon slug="to-do" />
              <span className="text-[11.5px] font-medium text-foreground/95">
                To Do
              </span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                1
              </span>
            </div>
            <Plus className="size-3.5 text-muted-foreground" />
          </div>
          <RealTaskCard
            taskKey="WR-1"
            title="Draft landing launch copy"
            labels={[
              { name: "Frontend", color: "#3b82f6" },
              { name: "Copy", color: "#8b5cf6" },
            ]}
            priority="high"
            due="May 14"
          />
        </div>
      </div>

      {/* Shortcut hint footer */}
      <div className="flex items-center justify-between border-t border-border/70 bg-muted/25 px-3 py-1.5 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          Press <Keycap size="sm">/</Keycap> to search &middot;{" "}
          <Keycap size="sm">f</Keycap> to filter
        </span>
        <span className="font-mono text-[9.5px]">Instant local match</span>
      </div>
    </RealProjectWindow>
  );
}

/* -------------------------------------------------------------------------- */
/* Work Surfaces Showcase Section Wrapper (hydrated island)                   */
/* -------------------------------------------------------------------------- */

const WORK_SURFACE_TABS: readonly FeatureShowcaseTab[] = [
  {
    id: "board",
    title: "Kanban board",
    description:
      "Drag tasks smoothly between customizable columns with human task keys (WR-1), colored labels, priorities, due dates, and checklists. Final columns step back visually and include one-click archive sweep.",
    icon: <SquareKanban className="size-4" />,
    mockupLabel:
      "Nanoboard Kanban board view showing To Do, In Progress, and Done columns for the Website relaunch project.",
    mockup: <KanbanBoardMockup />,
  },
  {
    id: "list",
    title: "Grouped list",
    description:
      "Scan every task in collapsible column groups with inline priority icons, sequential task keys, bordered label tags, checklist progress, and relative due dates.",
    icon: <List className="size-4" />,
    mockupLabel:
      "Nanoboard grouped List view showing tasks grouped under In Progress, In Review, and To Do columns.",
    mockup: <ListViewMockup />,
  },
  {
    id: "calendar",
    title: "Month calendar",
    description:
      "See multi-day task spans laid across a clean month grid, color-coded by column so upcoming deadlines and overlapping schedules stand out immediately.",
    icon: <Calendar className="size-4" />,
    mockupLabel:
      "Nanoboard Calendar view showing May 2026 with column-colored multi-day task span bars.",
    mockup: <CalendarViewMockup />,
  },
  {
    id: "timeline",
    title: "Gantt timeline",
    description:
      "Plot dated tasks along a horizontal day axis with a sticky task column, weekend shading, and a highlighted today column. Drag bars or edges to reschedule dates directly.",
    icon: <ChartGantt className="size-4" />,
    mockupLabel:
      "Nanoboard Gantt Timeline view showing horizontal column-colored bars across May 2026 with a highlighted Today column.",
    mockup: <TimelineViewMockup />,
  },
  {
    id: "search-filter",
    title: "Instant search & filters",
    description:
      "Press / to search by task key or title and f to filter by column, priority, or label — with active filter chips and instant client-side matching against IndexedDB.",
    keycaps: ["/", "f"],
    icon: <Search className="size-4" />,
    mockupLabel:
      "Nanoboard board toolbar with expanded search input, active filter chips, and filtered task cards.",
    mockup: <SearchFilterMockup />,
  },
];

export function WorkSurfacesShowcase({ headingId }: { headingId?: string }) {
  return (
    <FeatureShowcase
      eyebrow="Work surfaces"
      heading="Four views of the same local project."
      headingId={headingId}
      subtitle="Switch between Kanban board, grouped list, month calendar, and Gantt timeline without duplicating a single task. Every surface reads directly from IndexedDB."
      direction="media-right"
      canvasTone="sky"
      tabs={WORK_SURFACE_TABS}
      tablistLabel="Nanoboard work surfaces"
    />
  );
}
