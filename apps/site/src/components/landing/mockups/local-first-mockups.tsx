import type { ReactNode } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowUpFromLine,
  CheckCircle2,
  ChevronRight,
  ChevronsUpDown,
  Database,
  FileDown,
  FileJson,
  HardDrive,
  HardDriveDownload,
  PanelLeft,
  RotateCcw,
  Trash2,
  WifiOff,
} from "lucide-react";
import {
  FeatureShowcase,
  type FeatureShowcaseTab,
} from "@/components/landing/feature-showcase";

/* -------------------------------------------------------------------------- */
/* Real apps/web window frame                                                 */
/* -------------------------------------------------------------------------- */

function LocalAppFrame({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-xl border border-border/90 bg-background shadow-[0_18px_44px_-22px_rgba(16,110,75,0.22),0_2px_10px_-2px_rgba(15,23,42,0.08)] select-none dark:border-white/12 dark:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.82)]"
    >
      <div className="flex h-10 items-center justify-between gap-2 border-b border-border/80 bg-background px-3">
        {header}
      </div>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. IndexedDB & Offline PWA — mirrors SidebarStorageStatus + local DB state */
/* -------------------------------------------------------------------------- */

function IndexedDbOfflineMockup() {
  const tables = [
    { name: "projects", rows: "2" },
    { name: "columns", rows: "10" },
    { name: "tasks", rows: "34" },
    { name: "pages", rows: "6" },
    { name: "whiteboards", rows: "2" },
    { name: "stickies", rows: "5" },
  ];

  return (
    <LocalAppFrame
      header={
        <>
          <div className="flex items-center gap-1.5 text-xs">
            <HardDrive className="size-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-card-foreground">
              Local storage
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9.5px] font-medium text-emerald-700 dark:text-emerald-300">
            <WifiOff className="size-2.5" />
            Offline PWA
          </span>
        </>
      }
    >
      <div className="space-y-3 bg-background p-3.5">
        {/* Real SidebarStorageStatus card */}
        <div className="flex flex-col gap-1 rounded-lg border border-sidebar-border/80 bg-sidebar-accent/40 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <HardDrive className="size-3.5 text-muted-foreground" />
              <span>Local storage</span>
            </span>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              1.8 MB
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              Backed up 2h ago
            </span>
            <HardDriveDownload className="size-3 text-muted-foreground" />
          </div>
        </div>

        {/* IndexedDB Dexie tables */}
        <div className="grid grid-cols-3 gap-1.5">
          {tables.map((t) => (
            <div
              key={t.name}
              className="flex items-center justify-between rounded-md border border-border/75 bg-card px-2 py-1.5 font-mono text-[10px]"
            >
              <span className="truncate text-muted-foreground">{t.name}</span>
              <span className="font-semibold tabular-nums text-foreground">
                {t.rows}
              </span>
            </div>
          ))}
        </div>

        {/* Zero network requests footer */}
        <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-[10.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            IndexedDB (Dexie)
          </span>
          <span className="font-mono text-[10px]">0 network requests</span>
        </div>
      </div>
    </LocalAppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Whole-workspace Backup & Restore — mirrors DataSettings + RestoreDialog */
/* -------------------------------------------------------------------------- */

function BackupRestoreMockup() {
  const counts = [
    { label: "Projects", count: 2 },
    { label: "Tasks", count: 34 },
    { label: "Pages", count: 6 },
    { label: "Whiteboards", count: 2 },
  ];

  return (
    <LocalAppFrame
      header={
        <>
          <div className="flex items-center gap-1.5 text-xs">
            <FileJson className="size-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-card-foreground">
              Settings &rsaquo; Data
            </span>
          </div>
          <span className="font-mono text-[9.5px] text-muted-foreground">
            nanoboard-backup
          </span>
        </>
      }
    >
      <div className="space-y-3 bg-background p-3.5">
        {/* Real DataSettings control rows */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border/75 bg-card px-3 py-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground">
                Whole-workspace backup
              </p>
              <p className="truncate text-[10.5px] text-muted-foreground">
                Self-describing JSON snapshot of all local data
              </p>
            </div>
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[10.5px] font-medium text-primary-foreground">
              <HardDriveDownload className="size-3" />
              Download
            </span>
          </div>
        </div>

        {/* Real RestoreBackupDialog summary preview */}
        <div className="rounded-lg border border-border bg-muted/25 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium text-foreground">
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              nanoboard-backup-2026-05-13.json
            </span>
            <span className="font-mono text-[9.5px] text-muted-foreground">
              v1
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {counts.map((item) => (
              <div
                key={item.label}
                className="min-w-0 rounded-md border border-border/70 bg-background px-2 py-1.5 text-center"
              >
                <div className="font-mono text-xs font-semibold tabular-nums text-foreground">
                  {item.count}
                </div>
                <div className="truncate text-[9.5px] text-muted-foreground">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2">
            <span className="text-[10px] text-muted-foreground">
              Preview before replacing local data
            </span>
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-border bg-background px-2 text-[10px] font-medium text-foreground">
              <RotateCcw className="size-2.5" />
              Restore everything
            </span>
          </div>
        </div>
      </div>
    </LocalAppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Kaneo-compatible Task Transfer — mirrors ExportTasks / ImportTasks      */
/* -------------------------------------------------------------------------- */

function TaskTransferMockup() {
  return (
    <LocalAppFrame
      header={
        <>
          <div className="flex items-center gap-1.5 text-xs">
            <ArrowUpFromLine className="size-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-card-foreground">
              Website relaunch &rsaquo; Task transfer
            </span>
          </div>
          <span className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground">
            Per-project
          </span>
        </>
      }
    >
      <div className="space-y-3 bg-background p-3.5">
        {/* Export / Import action bar mirroring NavProjects menu */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-card px-3 py-2">
            <ArrowUpFromLine className="size-3.5 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="truncate text-[11.5px] font-medium text-foreground">
                Export tasks
              </p>
              <p className="truncate font-mono text-[9.5px] text-muted-foreground">
                WR-tasks.json
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-[var(--landing-accent)]/35 bg-[var(--landing-accent-soft)]/50 px-3 py-2">
            <FileDown className="size-3.5 shrink-0 text-[var(--landing-accent)]" />
            <div className="min-w-0">
              <p className="truncate text-[11.5px] font-medium text-foreground">
                Import tasks
              </p>
              <p className="truncate font-mono text-[9.5px] text-muted-foreground">
                Append-only
              </p>
            </div>
          </div>
        </div>

        {/* Per-task import outcome summary */}
        <div className="divide-y divide-border/60 rounded-lg border border-border/80 bg-card">
          <div className="flex items-center justify-between px-3 py-2 text-[11px]">
            <span className="font-medium text-foreground">
              Kaneo JSON interchange
            </span>
            <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
              4 imported · 0 failed
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 text-[10.5px]">
            <span className="truncate text-foreground/90">
              Descriptions converted Markdown &harr; HTML
            </span>
            <CheckCircle2 className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 text-[10.5px]">
            <span className="truncate text-foreground/90">
              <span className="font-mono text-[10px]">archivedAt</span>{" "}
              round-tripped intact
            </span>
            <CheckCircle2 className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground">
          Appends tasks into this project without replacing your other projects,
          pages, or whiteboards.
        </p>
      </div>
    </LocalAppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Soft-Archive & Sweep — mirrors routes/_app/project/$projectId/archives  */
/* -------------------------------------------------------------------------- */

function ArchiveSweepMockup() {
  const archivedTasks = [
    { key: "WR-5", title: "Add Kaneo task transfer", date: "May 12, 2026" },
    { key: "WR-6", title: "Seed demo workspace", date: "May 10, 2026" },
    { key: "WR-8", title: "Wire PWA offline manifest", date: "May 8, 2026" },
  ];

  return (
    <LocalAppFrame
      header={
        <>
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            <PanelLeft className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="h-3.5 w-px bg-border/80" />
            <span className="truncate text-[11px] font-semibold text-card-foreground">
              Website relaunch
            </span>
            <ChevronRight className="size-3 shrink-0 text-muted-foreground/60" />
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-foreground">
              <span>Archives</span>
              {/* Real archive count pill from ProjectLayout */}
              <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand-100 px-1.5 text-[10px] font-semibold tabular-nums text-brand-800 dark:bg-brand-900 dark:text-brand-100">
                3
              </span>
              <ChevronsUpDown className="size-2.5 text-foreground/65" />
            </span>
          </div>
          <span className="inline-flex h-6 items-center gap-1 rounded-md border border-border bg-background px-2 text-[10px] font-medium text-foreground">
            <Archive className="size-3 text-muted-foreground" />
            Sweep Done
          </span>
        </>
      }
    >
      {/* Real ArchiveRow list (`h-10 border-b border-border/50 px-3.5`) */}
      <div className="bg-background">
        {archivedTasks.map((task) => (
          <div
            key={task.key}
            className="flex h-10 items-center gap-2.5 border-b border-border/50 px-3.5 last:border-0"
          >
            <span className="w-11 shrink-0 font-mono text-[11px] text-muted-foreground">
              {task.key}
            </span>
            <span className="min-w-0 flex-1 truncate text-xs text-foreground">
              {task.title}
            </span>
            <span className="hidden shrink-0 text-[10.5px] text-muted-foreground sm:inline">
              {task.date}
            </span>
            <div className="flex shrink-0 items-center gap-1 text-muted-foreground">
              <span className="inline-flex size-6 items-center justify-center rounded-md bg-accent/60 text-foreground">
                <ArchiveRestore className="size-3.5" />
              </span>
              <span className="inline-flex size-6 items-center justify-center rounded-md">
                <Trash2 className="size-3.5" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Invariant footer */}
      <div className="flex items-center justify-between border-t border-border/70 bg-muted/25 px-3.5 py-2 text-[10px] text-muted-foreground">
        <span>Only final-column tasks can be archived</span>
        <span className="font-mono text-[9.5px]">Restores in place</span>
      </div>
    </LocalAppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Local-First Showcase Section Wrapper (hydrated island)                     */
/* -------------------------------------------------------------------------- */

const LOCAL_FIRST_TABS: readonly FeatureShowcaseTab[] = [
  {
    id: "indexeddb-pwa",
    title: "Browser-native IndexedDB & offline PWA",
    description:
      "Every project, task, page, whiteboard, and sticky lives in your browser's IndexedDB via Dexie. Install Nanoboard as a PWA and keep working offline with zero servers.",
    icon: <Database className="size-4" />,
    mockupLabel:
      "Nanoboard local storage status card and IndexedDB Dexie table overview showing offline PWA readiness and zero network requests.",
    mockup: <IndexedDbOfflineMockup />,
  },
  {
    id: "backup-restore",
    title: "Whole-workspace backup & restore",
    description:
      "Download a self-describing JSON backup envelope (format: nanoboard-backup) containing all local tables verbatim. Restoring always previews item counts before replacing data.",
    icon: <HardDriveDownload className="size-4" />,
    mockupLabel:
      "Nanoboard Data settings and Restore Backup preview dialog showing counts for Projects, Tasks, Pages, and Whiteboards.",
    mockup: <BackupRestoreMockup />,
  },
  {
    id: "task-transfer",
    title: "Kaneo-compatible task transfer",
    description:
      "Move tasks in or out of a single project using the Kaneo-compatible JSON interchange format — append-only, with Markdown ↔ HTML descriptions and per-task outcomes.",
    icon: <ArrowUpFromLine className="size-4" />,
    mockupLabel:
      "Nanoboard per-project Export and Import task transfer summary using the Kaneo-compatible JSON interchange format.",
    mockup: <TaskTransferMockup />,
  },
  {
    id: "archive-sweep",
    title: "Soft-archive & sweep",
    description:
      "Sweep completed tasks out of final columns in one click to keep work surfaces clear. Archived tasks stay searchable under Archives and restore back to their exact column and position.",
    icon: <Archive className="size-4" />,
    mockupLabel:
      "Nanoboard Archives view listing soft-archived tasks with Restore and Delete actions plus a Sweep Done trigger.",
    mockup: <ArchiveSweepMockup />,
  },
];

export function LocalFirstShowcase({ headingId }: { headingId?: string }) {
  return (
    <FeatureShowcase
      eyebrow="Local-first & data ownership"
      heading="Your browser is the database."
      headingId={headingId}
      subtitle="No accounts, no cloud sync, and no vendor lock-in. Store everything locally in IndexedDB, back up your entire database as JSON, or transfer project tasks anytime."
      direction="media-left"
      canvasTone="mint"
      tabs={LOCAL_FIRST_TABS}
      tablistLabel="Local-first storage and data ownership"
    />
  );
}
