import type { ReactNode } from "react";
import { clsx } from "clsx";
import {
  FeatureShowcase,
  type FeatureShowcaseTab,
} from "@/components/landing/feature-showcase";

function LocalMockupWindow({
  title,
  badge,
  rightSlot,
  children,
}: {
  title: string;
  badge?: string;
  rightSlot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-[14px] border border-[var(--landing-rail-strong)] bg-card shadow-[0_22px_52px_-22px_rgba(16,110,75,0.22),0_4px_14px_-4px_rgba(15,23,42,0.08)] select-none dark:border-white/12 dark:shadow-[0_26px_64px_-20px_rgba(0,0,0,0.84)]"
    >
      {/* Compact Nanoboard window bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-3 py-2 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          <span className="truncate font-heading text-xs font-semibold tracking-tight text-foreground">
            {title}
          </span>
          {badge && (
            <span className="shrink-0 rounded border border-border/80 bg-muted/70 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-muted-foreground">
              {badge}
            </span>
          )}
        </div>
        {rightSlot && <div className="flex items-center gap-1.5">{rightSlot}</div>}
      </div>

      {children}
    </div>
  );
}

interface IndexedDbTableRow {
  name: string;
  count: string;
  kind: "core" | "surface" | "binary";
}

const INDEXEDDB_TABLES: readonly IndexedDbTableRow[] = [
  { name: "projects", count: "3 rows", kind: "core" },
  { name: "columns", count: "15 rows", kind: "core" },
  { name: "tasks", count: "42 rows", kind: "core" },
  { name: "labels", count: "12 rows", kind: "core" },
  { name: "pages", count: "8 rows", kind: "surface" },
  { name: "whiteboards", count: "2 scenes", kind: "surface" },
  { name: "stickies", count: "6 notes", kind: "surface" },
  { name: "pageAssets", count: "4 blobs", kind: "binary" },
];

/**
 * 1. Browser-native IndexedDB & offline PWA mockup.
 */
export function IndexedDbOfflineMockup() {
  return (
    <LocalMockupWindow
      title="Local storage"
      badge="nanoboard"
      rightSlot={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-0.5 font-mono text-[9.5px] font-medium text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-300">
          <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          Offline ready
        </span>
      }
    >
      <div className="space-y-3 bg-muted/20 p-3 sm:p-3.5">
        {/* Two status summary cards: IndexedDB + PWA */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-border/80 bg-card p-2.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase">
                IndexedDB
              </span>
              <span className="rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9px] font-medium text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                Dexie
              </span>
            </div>
            <p className="mt-1.5 font-heading text-sm font-semibold tracking-tight text-foreground">
              12 local tables
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full w-[22%] rounded-full bg-emerald-500 dark:bg-emerald-400" />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[9.5px] text-muted-foreground">
              <span>1.4 MB used</span>
              <span>On-device</span>
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-2.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase">
                Offline PWA
              </span>
              <span className="rounded bg-[var(--landing-accent-soft)] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[var(--landing-accent)]">
                Installable
              </span>
            </div>
            <p className="mt-1.5 font-heading text-sm font-semibold tracking-tight text-foreground">
              App shell cached
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
              <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <svg viewBox="0 0 12 12" fill="none" className="size-2.5">
                  <path
                    d="M2.8 6.2 5 8.4 9.2 3.8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="truncate">Opens with Wi-Fi off</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[9.5px] text-muted-foreground">
              <span>Service worker</span>
              <span className="text-emerald-700 dark:text-emerald-300">
                Active
              </span>
            </div>
          </div>
        </div>

        {/* Local Dexie table inspector */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/35 px-3 py-1.5">
            <span className="font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase">
              Browser database tables
            </span>
            <span className="font-mono text-[9.5px] text-muted-foreground">
              IndexedDB · Read/write
            </span>
          </div>
          <div className="grid grid-cols-2">
            {INDEXEDDB_TABLES.map((table, idx) => (
              <div
                key={table.name}
                className={clsx(
                  "flex items-center justify-between gap-2 px-3 py-1.5",
                  idx % 2 === 0 && "border-r border-border/50",
                  idx >= 2 && "border-t border-border/50",
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={clsx(
                      "size-1.5 shrink-0 rounded-full",
                      table.kind === "core" && "bg-[var(--landing-accent)]",
                      table.kind === "surface" &&
                        "bg-emerald-500 dark:bg-emerald-400",
                      table.kind === "binary" &&
                        "bg-amber-500 dark:bg-amber-400",
                    )}
                  />
                  <span className="truncate font-mono text-[10.5px] font-medium text-foreground">
                    {table.name}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground">
                  {table.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer status strip */}
      <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
          <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          0 network requests
        </span>
        <span className="hidden sm:inline">Zero servers · Zero accounts</span>
      </div>
    </LocalMockupWindow>
  );
}

/**
 * 2. Whole-workspace Backup & Restore mockup (`format: "nanoboard-backup"`).
 */
export function BackupRestoreMockup() {
  return (
    <LocalMockupWindow
      title="Backup & Restore"
      badge="JSON v1"
      rightSlot={
        <span className="hidden font-mono text-[9.5px] text-muted-foreground sm:inline">
          nanoboard-2026-05-14.json
        </span>
      }
    >
      <div className="space-y-3 bg-muted/20 p-3 sm:p-3.5">
        {/* Self-describing JSON envelope */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-neutral-950 text-neutral-100 shadow-2xs dark:border-white/10 dark:bg-black/60">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-[9.5px] text-neutral-400">
            <span>Self-describing backup envelope</span>
            <span className="text-emerald-400">format: &quot;nanoboard-backup&quot;</span>
          </div>
          <div className="space-y-0.5 px-3 py-2.5 font-mono text-[10.5px] leading-relaxed">
            <div className="text-neutral-500">{"{"}</div>
            <div className="pl-3">
              <span className="text-sky-300">&quot;format&quot;</span>
              <span className="text-neutral-500">: </span>
              <span className="text-emerald-300">
                &quot;nanoboard-backup&quot;
              </span>
              <span className="text-neutral-500">,</span>
            </div>
            <div className="pl-3">
              <span className="text-sky-300">&quot;version&quot;</span>
              <span className="text-neutral-500">: </span>
              <span className="text-amber-300">1</span>
              <span className="text-neutral-500">,</span>
            </div>
            <div className="pl-3">
              <span className="text-sky-300">&quot;exportedAt&quot;</span>
              <span className="text-neutral-500">: </span>
              <span className="text-emerald-300">
                &quot;2026-05-14T09:12:00Z&quot;
              </span>
              <span className="text-neutral-500">,</span>
            </div>
            <div className="truncate pl-3">
              <span className="text-sky-300">&quot;tables&quot;</span>
              <span className="text-neutral-500">: {"{ "}</span>
              <span className="text-neutral-300">
                projects, columns, tasks, pages, whiteboards…
              </span>
              <span className="text-neutral-500">{" }"}</span>
            </div>
            <div className="text-neutral-500">{"}"}</div>
          </div>
        </div>

        {/* Restore Preview Panel */}
        <div className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-heading text-xs font-semibold tracking-tight text-foreground">
                Restore preview
              </span>
              <span className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9px] font-medium text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                Valid v1
              </span>
            </div>
            <span className="font-mono text-[9.5px] text-muted-foreground">
              12 tables verbatim
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {[
              { value: "3", label: "Projects" },
              { value: "42", label: "Tasks" },
              { value: "8", label: "Pages" },
              { value: "2", label: "Boards" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border/70 bg-muted/35 px-2 py-1.5 text-center"
              >
                <div className="font-mono text-xs font-semibold text-foreground">
                  {stat.value}
                </div>
                <div className="text-[9.5px] text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10.5px] text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/12 dark:text-amber-200">
            <span className="size-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
            <span className="truncate">
              Restoring replaces current browser data after confirmation.
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
            <span className="rounded-full border border-[var(--landing-rail-strong)] bg-background px-2.5 py-1 text-[10px] font-medium text-foreground">
              Download current first
            </span>
            <span className="rounded-full bg-primary px-3 py-1 text-[10px] font-medium text-primary-foreground">
              Replace &amp; restore
            </span>
          </div>
        </div>
      </div>
    </LocalMockupWindow>
  );
}

interface TransferOutcomeRow {
  key: string;
  title: string;
  column: string;
  detailBadge?: string;
}

const TRANSFER_OUTCOMES: readonly TransferOutcomeRow[] = [
  {
    key: "WR-10",
    title: "Audit keyboard focus rings",
    column: "To Do",
  },
  {
    key: "WR-11",
    title: "Migrate release notes spec",
    column: "In Progress",
    detailBadge: "MD → HTML",
  },
  {
    key: "WR-12",
    title: "Verify offline PWA precache",
    column: "Done",
    detailBadge: "archivedAt",
  },
];

/**
 * 3. Kaneo-compatible per-project Task Transfer mockup (append-only, distinct from backup).
 */
export function TaskTransferMockup() {
  return (
    <LocalMockupWindow
      title="Website relaunch"
      badge="WR"
      rightSlot={
        <span className="rounded-full border border-[var(--landing-accent)]/30 bg-[var(--landing-accent-soft)] px-2 py-0.5 font-mono text-[9.5px] font-medium text-[var(--landing-accent)]">
          Task transfer
        </span>
      }
    >
      <div className="space-y-3 bg-muted/20 p-3 sm:p-3.5">
        {/* Source -> Target transfer banner */}
        <div className="rounded-xl border border-border/80 bg-card p-2.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 font-mono text-[10px]">
              <span className="truncate rounded border border-border/80 bg-muted/60 px-1.5 py-0.5 text-foreground">
                kaneo-tasks.json
              </span>
              <svg
                viewBox="0 0 14 10"
                fill="none"
                className="h-2.5 w-3.5 shrink-0 text-[var(--landing-accent)]"
              >
                <path
                  d="M1 5h11.5M9.5 1.75 12.75 5 9.5 8.25"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="truncate rounded border border-[var(--landing-accent)]/35 bg-[var(--landing-accent-soft)] px-1.5 py-0.5 font-medium text-[var(--landing-accent)]">
                WR · Append-only
              </span>
            </div>
            <span className="font-mono text-[9px] text-muted-foreground">
              Per project
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-2 py-1.5 dark:bg-emerald-400/10">
              <div className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                3
              </div>
              <div className="text-[9.5px] text-muted-foreground">Imported</div>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/35 px-2 py-1.5">
              <div className="font-mono text-xs font-semibold text-foreground">
                2
              </div>
              <div className="text-[9.5px] text-muted-foreground">
                Labels matched
              </div>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/35 px-2 py-1.5">
              <div className="font-mono text-xs font-semibold text-foreground">
                1
              </div>
              <div className="text-[9.5px] text-muted-foreground">
                Archived kept
              </div>
            </div>
          </div>
        </div>

        {/* Per-task outcomes list */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/35 px-3 py-1.5">
            <span className="font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase">
              Per-task outcomes
            </span>
            <span className="font-mono text-[9.5px] text-muted-foreground">
              Kaneo JSON
            </span>
          </div>
          <div className="divide-y divide-border/50">
            {TRANSFER_OUTCOMES.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {row.key}
                  </span>
                  <span className="truncate text-[11.5px] font-medium text-foreground">
                    {row.title}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {row.detailBadge && (
                    <span className="hidden rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground sm:inline">
                      {row.detailBadge}
                    </span>
                  )}
                  <span className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9px] font-medium text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                    Imported
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer note explicitly separating backup from task transfer */}
      <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span>Existing tasks untouched</span>
        <span className="hidden sm:inline">Distinct from backups</span>
      </div>
    </LocalMockupWindow>
  );
}

interface ArchivedTaskRow {
  key: string;
  title: string;
  archivedDate: string;
  highlighted?: boolean;
}

const ARCHIVED_TASKS: readonly ArchivedTaskRow[] = [
  {
    key: "WR-5",
    title: "Set up offline PWA precache",
    archivedDate: "May 12",
    highlighted: true,
  },
  {
    key: "WR-7",
    title: "Finalize light & dark tokens",
    archivedDate: "May 10",
  },
  {
    key: "WR-4",
    title: "Configure static docs search",
    archivedDate: "May 8",
  },
];

/**
 * 4. Soft-Archive & Sweep mockup — final column sweep + Archives view with in-place Restore.
 */
export function ArchiveSweepMockup() {
  return (
    <LocalMockupWindow
      title="Website relaunch"
      badge="WR"
      rightSlot={
        <div className="inline-flex items-center rounded-md border border-border/80 bg-muted/50 p-0.5 text-[10px]">
          <span className="hidden rounded-[4px] px-1.5 py-0.5 text-muted-foreground sm:inline">
            Board
          </span>
          <span className="rounded-[4px] bg-card px-1.5 py-0.5 font-medium text-foreground shadow-2xs">
            Archives
          </span>
        </div>
      }
    >
      <div className="space-y-3 bg-muted/20 p-3 sm:p-3.5">
        {/* Final column bulk Sweep bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/8 px-3 py-2.5 dark:border-emerald-400/35 dark:bg-emerald-400/10">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              <svg viewBox="0 0 12 12" fill="none" className="size-2.5">
                <path
                  d="M2.8 6.2 5 8.4 9.2 3.8"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                <span>Done</span>
                <span className="rounded bg-card/80 px-1 py-0.5 font-mono text-[9px] text-muted-foreground">
                  isFinal
                </span>
              </div>
              <p className="truncate text-[10px] text-muted-foreground">
                Sweep completed cards off every work surface
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-600/30 bg-card px-2.5 py-1 font-mono text-[9.5px] font-medium text-emerald-700 shadow-2xs dark:border-emerald-400/30 dark:text-emerald-300">
            Archive completed (3)
          </span>
        </div>

        {/* Archives route list with Restore action */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/35 px-3 py-1.5">
            <span className="font-mono text-[9.5px] font-medium tracking-wider text-muted-foreground uppercase">
              Archived tasks · 3
            </span>
            <span className="font-mono text-[9.5px] text-muted-foreground">
              /archives
            </span>
          </div>

          <div className="divide-y divide-border/50">
            {ARCHIVED_TASKS.map((task) => (
              <div
                key={task.key}
                className={clsx(
                  "flex items-center justify-between gap-2.5 px-3 py-2.5",
                  task.highlighted &&
                    "bg-[var(--landing-accent-soft)]/50 dark:bg-[var(--landing-accent-soft)]/30",
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {task.key}
                    </span>
                    <span className="truncate text-[11.5px] font-medium text-foreground">
                      {task.title}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9.5px] text-muted-foreground">
                    <span>Done</span>
                    <span>&middot;</span>
                    <span>Archived {task.archivedDate}</span>
                  </div>
                </div>

                <span
                  className={clsx(
                    "shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium",
                    task.highlighted
                      ? "border-[var(--landing-accent)]/45 bg-[var(--landing-accent)] text-white"
                      : "border-[var(--landing-rail-strong)] bg-background text-foreground",
                  )}
                >
                  Restore
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span className="truncate">
          Restore returns task to original column &amp; position
        </span>
        <span className="hidden shrink-0 rounded border border-border/70 bg-card px-1.5 py-0.5 text-[9px] sm:inline">
          archivedAt
        </span>
      </div>
    </LocalMockupWindow>
  );
}

const LOCAL_FIRST_TABS: readonly FeatureShowcaseTab[] = [
  {
    id: "indexeddb-pwa",
    title: "Browser-native IndexedDB & offline PWA",
    description:
      "Every project, column, task, page, and whiteboard lives inside your browser's IndexedDB via Dexie. Install Nanoboard as an offline PWA with zero accounts and zero network requests.",
    badge: "Offline",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <ellipse
          cx="8"
          cy="3.75"
          rx="5"
          ry="1.75"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M3 3.75v8.5C3 13.22 5.24 14 8 14s5-.78 5-1.75v-8.5"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M3 8c0 .97 2.24 1.75 5 1.75S13 8.97 13 8"
          stroke="currentColor"
          strokeWidth="1.3"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's local IndexedDB storage and installable offline PWA status showing 12 local Dexie tables and zero network requests",
    mockup: <IndexedDbOfflineMockup />,
  },
  {
    id: "backup-restore",
    title: "Whole-workspace Backup & Restore",
    description:
      "Export a self-describing nanoboard-backup JSON snapshot containing all 12 tables verbatim for safekeeping. Restoring always shows a preview and lets you download current data before replacing.",
    badge: "JSON v1",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <path
          d="M8 2.5v7m0 0-2.5-2.5M8 9.5l2.5-2.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M2.75 10.5v1.75A1.25 1.25 0 0 0 4 13.5h8a1.25 1.25 0 0 0 1.25-1.25V10.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's whole-workspace Backup and Restore dialog displaying the nanoboard-backup JSON envelope and pre-replace restore preview",
    mockup: <BackupRestoreMockup />,
  },
  {
    id: "task-transfer",
    title: "Kaneo-compatible Task Transfer",
    description:
      "Move tasks into or out of a single project using Kaneo-compatible JSON. Intentionally distinct from backups, transfer is append-only, converts Markdown and HTML descriptions, and reports per-task outcomes.",
    badge: "Per project",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <path
          d="M3 5.25h10m0 0L10.5 2.75M13 5.25 10.5 7.75M13 10.75H3m0 0 2.5-2.5M3 10.75l2.5 2.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's Kaneo-compatible per-project Task Transfer showing append-only import metrics and per-task outcomes",
    mockup: <TaskTransferMockup />,
  },
  {
    id: "archive-sweep",
    title: "Soft-Archive & Sweep",
    description:
      "Sweep finished tasks out of any final column in one action. Soft-archived tasks disappear from the board, list, calendar, and timeline while remaining lossless and restorable in place from Archives.",
    badge: "Lossless",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <rect
          x="2"
          y="2.75"
          width="12"
          height="3"
          rx="0.9"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M3.25 5.75v6.5c0 .69.56 1.25 1.25 1.25h7c.69 0 1.25-.56 1.25-1.25v-6.5M6.5 9h3"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's final column Archive completed sweep and Archives list with in-place Restore buttons",
    mockup: <ArchiveSweepMockup />,
  },
];

export interface LocalFirstShowcaseProps {
  headingId?: string;
}

/**
 * Interactive Showcase 3 island — Local-First & Data Ownership (`#local-first`).
 */
export function LocalFirstShowcase({
  headingId = "local-first-heading",
}: LocalFirstShowcaseProps) {
  return (
    <FeatureShowcase
      eyebrow="Local-first & data ownership"
      heading="Your browser is the database."
      headingId={headingId}
      subtitle="No accounts, no backend, and no vendor lock-in. Keep every project local in IndexedDB, download whole-workspace backups anytime, transfer tasks between tools, and sweep finished columns cleanly."
      direction="media-left"
      canvasTone="mint"
      tabs={LOCAL_FIRST_TABS}
      tablistLabel="Local-first and data ownership capabilities"
    />
  );
}
