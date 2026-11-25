import type { ReactNode } from "react";
import {
  FeatureShowcase,
  type FeatureShowcaseTab,
} from "@/components/landing/feature-showcase";
import { Keycap } from "@/components/landing/keycap";

function CreativeWindow({
  breadcrumb,
  badge,
  rightSlot,
  children,
}: {
  breadcrumb: ReactNode;
  badge?: string;
  rightSlot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-[14px] border border-[var(--landing-rail-strong)] bg-card shadow-[0_22px_52px_-22px_rgba(91,59,196,0.2),0_4px_14px_-4px_rgba(15,23,42,0.08)] select-none dark:border-white/12 dark:shadow-[0_26px_64px_-20px_rgba(0,0,0,0.84)]"
    >
      {/* Compact Nanoboard chrome bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-3 py-2 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          {breadcrumb}
          {badge && (
            <span className="shrink-0 rounded border border-border/80 bg-muted/70 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-muted-foreground">
              {badge}
            </span>
          )}
        </div>
        {rightSlot && (
          <div className="flex shrink-0 items-center gap-1.5">{rightSlot}</div>
        )}
      </div>

      {children}
    </div>
  );
}

/**
 * 1. Per-project Excalidraw Whiteboard Mockup — toolbar, vector nodes, curved arrows,
 * selection handles, and light/dark legible strokes.
 */
export function ExcalidrawWhiteboardMockup() {
  return (
    <CreativeWindow
      breadcrumb={
        <>
          <span className="size-2 shrink-0 rounded-full bg-violet-500 dark:bg-violet-400" />
          <span className="truncate font-heading text-xs font-semibold tracking-tight text-foreground">
            Website relaunch
          </span>
        </>
      }
      badge="WR"
      rightSlot={
        <>
          <span className="rounded-md bg-violet-500/12 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-violet-700 dark:bg-violet-400/18 dark:text-violet-300">
            Whiteboard
          </span>
          <span className="hidden items-center gap-1 font-mono text-[9.5px] text-emerald-700 sm:inline-flex dark:text-emerald-400">
            <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            Saved
          </span>
        </>
      }
    >
      {/* Excalidraw Canvas Surface */}
      <div className="relative bg-background px-3 pt-3 pb-3.5 sm:px-4">
        {/* Drafting dot pattern */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--landing-rail)_1px,transparent_0)] [background-size:16px_16px] opacity-80" />

        {/* Floating Excalidraw-style Toolbar */}
        <div className="relative z-10 mx-auto mb-2.5 flex w-fit items-center gap-0.5 rounded-lg border border-border/85 bg-card/95 p-1 shadow-xs backdrop-blur-xs">
          {/* Select cursor */}
          <span className="flex size-6 items-center justify-center rounded-md text-muted-foreground">
            <svg viewBox="0 0 14 14" fill="none" className="size-3.5">
              <path
                d="M3.2 2.4 10.6 6.2 7.1 7.2 5.6 10.6 3.2 2.4Z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          {/* Active Rectangle tool */}
          <span className="flex size-6 items-center justify-center rounded-md bg-violet-500/15 text-violet-700 dark:bg-violet-400/20 dark:text-violet-300">
            <svg viewBox="0 0 14 14" fill="none" className="size-3.5">
              <rect
                x="2.5"
                y="3"
                width="9"
                height="8"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>
          </span>
          {/* Diamond */}
          <span className="flex size-6 items-center justify-center rounded-md text-muted-foreground">
            <svg viewBox="0 0 14 14" fill="none" className="size-3.5">
              <path
                d="M7 2.2 11.8 7 7 11.8 2.2 7 7 2.2Z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          {/* Arrow */}
          <span className="flex size-6 items-center justify-center rounded-md text-muted-foreground">
            <svg viewBox="0 0 14 14" fill="none" className="size-3.5">
              <path
                d="M2.5 11 11 2.5m0 0H6.5m4.5 0V7"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          {/* Pencil */}
          <span className="flex size-6 items-center justify-center rounded-md text-muted-foreground">
            <svg viewBox="0 0 14 14" fill="none" className="size-3.5">
              <path
                d="M2.5 9.5c1.5-2 3 2 4.5 0s2.8-2.5 4.5-4.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          {/* Text */}
          <span className="flex size-6 items-center justify-center rounded-md font-mono text-[11px] font-semibold text-muted-foreground">
            A
          </span>
        </div>

        {/* Vector Diagram Canvas */}
        <div className="relative z-10 w-full">
          <svg
            viewBox="0 0 420 218"
            fill="none"
            className="h-auto w-full overflow-visible"
          >
            {/* Subtle dashed group box around Local Data Flow */}
            <rect
              x="16"
              y="14"
              width="388"
              height="190"
              rx="12"
              className="fill-muted/20 stroke-neutral-400/35 dark:fill-white/[0.02] dark:stroke-white/15"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
            <text
              x="28"
              y="32"
              className="fill-neutral-500 font-mono text-[9.5px] dark:fill-neutral-400"
            >
              release-architecture.excalidraw
            </text>

            {/* Left Node: IndexedDB (Dexie) */}
            <rect
              x="28"
              y="72"
              width="102"
              height="56"
              rx="10"
              className="fill-violet-50 stroke-violet-600 dark:fill-violet-950/75 dark:stroke-violet-400"
              strokeWidth="1.6"
            />
            <text
              x="79"
              y="96"
              textAnchor="middle"
              className="fill-neutral-900 font-sans text-[11.5px] font-semibold dark:fill-neutral-100"
            >
              IndexedDB
            </text>
            <text
              x="79"
              y="112"
              textAnchor="middle"
              className="fill-violet-700 font-mono text-[9px] dark:fill-violet-300"
            >
              Dexie · local
            </text>

            {/* Center Selected Node: Project Views with Excalidraw selection handles */}
            <rect
              x="164"
              y="46"
              width="112"
              height="58"
              rx="10"
              className="fill-blue-50 stroke-[#174ECF] dark:fill-blue-950/70 dark:stroke-[#6691F5]"
              strokeWidth="1.7"
            />
            {/* Selection frame + 4 corner handles */}
            <rect
              x="159"
              y="41"
              width="122"
              height="68"
              rx="4"
              className="stroke-[#3E77FD]/70 dark:stroke-[#6691F5]/75"
              strokeWidth="1"
              strokeDasharray="3 2.5"
            />
            <rect
              x="156.5"
              y="38.5"
              width="5"
              height="5"
              rx="1"
              className="fill-white stroke-[#3E77FD] dark:fill-neutral-900 dark:stroke-[#6691F5]"
              strokeWidth="1.2"
            />
            <rect
              x="278.5"
              y="38.5"
              width="5"
              height="5"
              rx="1"
              className="fill-white stroke-[#3E77FD] dark:fill-neutral-900 dark:stroke-[#6691F5]"
              strokeWidth="1.2"
            />
            <rect
              x="156.5"
              y="106.5"
              width="5"
              height="5"
              rx="1"
              className="fill-white stroke-[#3E77FD] dark:fill-neutral-900 dark:stroke-[#6691F5]"
              strokeWidth="1.2"
            />
            <rect
              x="278.5"
              y="106.5"
              width="5"
              height="5"
              rx="1"
              className="fill-white stroke-[#3E77FD] dark:fill-neutral-900 dark:stroke-[#6691F5]"
              strokeWidth="1.2"
            />
            <text
              x="220"
              y="72"
              textAnchor="middle"
              className="fill-neutral-900 font-sans text-[11.5px] font-semibold dark:fill-neutral-100"
            >
              Work surfaces
            </text>
            <text
              x="220"
              y="88"
              textAnchor="middle"
              className="fill-[#174ECF] font-mono text-[9px] dark:fill-[#85A6F4]"
            >
              Board · Timeline
            </text>

            {/* Bottom Center Node: Rich Pages */}
            <rect
              x="168"
              y="136"
              width="104"
              height="48"
              rx="10"
              className="fill-amber-50 stroke-amber-600 dark:fill-amber-950/60 dark:stroke-amber-400"
              strokeWidth="1.6"
            />
            <text
              x="220"
              y="158"
              textAnchor="middle"
              className="fill-neutral-900 font-sans text-[11.5px] font-semibold dark:fill-neutral-100"
            >
              Rich pages
            </text>
            <text
              x="220"
              y="172"
              textAnchor="middle"
              className="fill-amber-800 font-mono text-[9px] dark:fill-amber-300"
            >
              TipTap + blobs
            </text>

            {/* Right Node: JSON Backup */}
            <rect
              x="306"
              y="84"
              width="86"
              height="54"
              rx="10"
              className="fill-emerald-50 stroke-emerald-600 dark:fill-emerald-950/65 dark:stroke-emerald-400"
              strokeWidth="1.6"
            />
            <text
              x="349"
              y="108"
              textAnchor="middle"
              className="fill-neutral-900 font-sans text-[11px] font-semibold dark:fill-neutral-100"
            >
              Snapshot
            </text>
            <text
              x="349"
              y="123"
              textAnchor="middle"
              className="fill-emerald-700 font-mono text-[9px] dark:fill-emerald-300"
            >
              .json file
            </text>

            {/* Curved Connector: IndexedDB -> Work surfaces */}
            <path
              d="M130 92 C146 92, 145 75, 160 75"
              className="stroke-neutral-700 dark:stroke-neutral-200"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M155 71.5 L161 75 L155 78.5"
              className="stroke-neutral-700 dark:stroke-neutral-200"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Curved Connector: IndexedDB -> Rich pages */}
            <path
              d="M130 112 C148 112, 146 158, 164 158"
              className="stroke-neutral-700 dark:stroke-neutral-200"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M159 154.5 L165 158 L159 161.5"
              className="stroke-neutral-700 dark:stroke-neutral-200"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Curved Connector: Work surfaces -> Snapshot */}
            <path
              d="M276 76 C294 76, 292 103, 303 103"
              className="stroke-neutral-700 dark:stroke-neutral-200"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M298 99.5 L304 103 L298 106.5"
              className="stroke-neutral-700 dark:stroke-neutral-200"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Curved Connector: Rich pages -> Snapshot */}
            <path
              d="M272 158 C293 158, 291 122, 303 122"
              className="stroke-neutral-600/80 dark:stroke-neutral-300/80"
              strokeWidth="1.4"
              strokeDasharray="3.5 3"
              strokeLinecap="round"
            />
            <path
              d="M298 118.5 L304 122 L298 125.5"
              className="stroke-neutral-600/80 dark:stroke-neutral-300/80"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Freehand annotation squiggle + note */}
            <path
              d="M36 168 C48 158, 56 174, 68 164 C78 156, 88 170, 102 162"
              className="stroke-violet-500/85 dark:stroke-violet-400/85"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <text
              x="36"
              y="185"
              className="fill-violet-700 font-mono text-[9px] dark:fill-violet-300"
            >
              offline-first ✓
            </text>
          </svg>
        </div>
      </div>

      {/* Bottom Canvas Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/75 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span>Scene triple · elements + appState + files</span>
        <span className="inline-flex items-center gap-1.5 rounded border border-border/80 bg-card px-1.5 py-0.5 text-foreground/80">
          <span>&minus;</span>
          <span>100%</span>
          <span>+</span>
        </span>
      </div>
    </CreativeWindow>
  );
}

/**
 * 2. Whiteboard Gallery Previews Mockup — `/whiteboard` lightweight thumbnail cards
 * backed by `whiteboardPreviews` rather than multi-MB scene rows.
 */
export function WhiteboardGalleryMockup() {
  return (
    <CreativeWindow
      breadcrumb={
        <>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            className="size-3.5 shrink-0 text-violet-600 dark:text-violet-400"
          >
            <rect
              x="2"
              y="2.5"
              width="5"
              height="4.5"
              rx="1"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <rect
              x="9"
              y="2.5"
              width="5"
              height="4.5"
              rx="1"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <rect
              x="2"
              y="9"
              width="5"
              height="4.5"
              rx="1"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <rect
              x="9"
              y="9"
              width="5"
              height="4.5"
              rx="1"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </svg>
          <span className="truncate font-heading text-xs font-semibold tracking-tight text-foreground">
            Whiteboard gallery
          </span>
        </>
      }
      badge="/whiteboard"
      rightSlot={
        <span className="font-mono text-[9.5px] text-muted-foreground">
          3 previews
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-2.5 bg-muted/20 p-3 sm:grid-cols-2 sm:p-3.5">
        {/* Preview Card 1: Website relaunch */}
        <div className="overflow-hidden rounded-xl border border-violet-500/35 bg-card shadow-2xs ring-1 ring-violet-500/12">
          <div className="relative flex h-24 items-center justify-center border-b border-border/70 bg-background px-3">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--landing-rail)_1px,transparent_0)] [background-size:12px_12px] opacity-75" />
            <svg
              viewBox="0 0 180 76"
              fill="none"
              className="relative z-10 h-full w-full"
            >
              <rect
                x="10"
                y="24"
                width="42"
                height="26"
                rx="5"
                className="fill-violet-50 stroke-violet-500 dark:fill-violet-950/75 dark:stroke-violet-400"
                strokeWidth="1.4"
              />
              <rect
                x="70"
                y="12"
                width="46"
                height="22"
                rx="5"
                className="fill-blue-50 stroke-[#3E77FD] dark:fill-blue-950/70 dark:stroke-[#6691F5]"
                strokeWidth="1.4"
              />
              <rect
                x="70"
                y="44"
                width="46"
                height="20"
                rx="5"
                className="fill-amber-50 stroke-amber-500 dark:fill-amber-950/60 dark:stroke-amber-400"
                strokeWidth="1.4"
              />
              <rect
                x="134"
                y="26"
                width="36"
                height="24"
                rx="5"
                className="fill-emerald-50 stroke-emerald-500 dark:fill-emerald-950/65 dark:stroke-emerald-400"
                strokeWidth="1.4"
              />
              <path
                d="M52 34 C60 34, 60 23, 68 23"
                className="stroke-neutral-500 dark:stroke-neutral-300"
                strokeWidth="1.2"
              />
              <path
                d="M52 40 C60 40, 60 54, 68 54"
                className="stroke-neutral-500 dark:stroke-neutral-300"
                strokeWidth="1.2"
              />
              <path
                d="M116 23 C124 23, 125 36, 132 36"
                className="stroke-neutral-500 dark:stroke-neutral-300"
                strokeWidth="1.2"
              />
            </svg>
          </div>
          <div className="flex items-center justify-between gap-2 px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full bg-[var(--landing-accent)]" />
              <span className="truncate text-[11px] font-medium text-foreground">
                Website relaunch
              </span>
            </div>
            <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground">
              WR · 18 KB
            </span>
          </div>
        </div>

        {/* Preview Card 2: Mobile PWA */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-2xs">
          <div className="relative flex h-24 items-center justify-center border-b border-border/70 bg-background px-3">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--landing-rail)_1px,transparent_0)] [background-size:12px_12px] opacity-75" />
            <svg
              viewBox="0 0 180 76"
              fill="none"
              className="relative z-10 h-full w-full"
            >
              {/* Wireframe mobile screens */}
              <rect
                x="22"
                y="12"
                width="36"
                height="52"
                rx="6"
                className="fill-neutral-100 stroke-neutral-500 dark:fill-neutral-900 dark:stroke-neutral-400"
                strokeWidth="1.3"
              />
              <rect
                x="28"
                y="20"
                width="24"
                height="6"
                rx="2"
                className="fill-[#3E77FD]/70 dark:fill-[#6691F5]/70"
              />
              <rect
                x="28"
                y="31"
                width="24"
                height="12"
                rx="2"
                className="fill-neutral-300/80 dark:fill-neutral-700"
              />
              <rect
                x="80"
                y="12"
                width="36"
                height="52"
                rx="6"
                className="fill-neutral-100 stroke-neutral-500 dark:fill-neutral-900 dark:stroke-neutral-400"
                strokeWidth="1.3"
              />
              <rect
                x="86"
                y="20"
                width="24"
                height="20"
                rx="2"
                className="fill-emerald-500/35 dark:fill-emerald-400/35"
              />
              <path
                d="M58 38 H78"
                className="stroke-neutral-600 dark:stroke-neutral-300"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <circle
                cx="144"
                cy="38"
                r="14"
                className="fill-amber-50 stroke-amber-500 dark:fill-amber-950/60 dark:stroke-amber-400"
                strokeWidth="1.4"
              />
              <path
                d="M116 38 H129"
                className="stroke-neutral-600 dark:stroke-neutral-300"
                strokeWidth="1.2"
              />
            </svg>
          </div>
          <div className="flex items-center justify-between gap-2 px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate text-[11px] font-medium text-foreground">
                Offline PWA shell
              </span>
            </div>
            <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground">
              PW · 14 KB
            </span>
          </div>
        </div>

        {/* Preview Card 3: Design Tokens */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-2xs">
          <div className="relative flex h-24 items-center justify-center border-b border-border/70 bg-background px-3">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--landing-rail)_1px,transparent_0)] [background-size:12px_12px] opacity-75" />
            <svg
              viewBox="0 0 180 76"
              fill="none"
              className="relative z-10 h-full w-full"
            >
              {/* Mind-map style token nodes */}
              <ellipse
                cx="90"
                cy="38"
                rx="28"
                ry="14"
                className="fill-violet-50 stroke-violet-500 dark:fill-violet-950/70 dark:stroke-violet-400"
                strokeWidth="1.4"
              />
              <circle
                cx="28"
                cy="20"
                r="10"
                className="fill-blue-100 stroke-[#3E77FD] dark:fill-blue-950/75 dark:stroke-[#6691F5]"
                strokeWidth="1.3"
              />
              <circle
                cx="28"
                cy="56"
                r="10"
                className="fill-amber-100 stroke-amber-500 dark:fill-amber-950/70 dark:stroke-amber-400"
                strokeWidth="1.3"
              />
              <circle
                cx="152"
                cy="20"
                r="10"
                className="fill-emerald-100 stroke-emerald-500 dark:fill-emerald-950/70 dark:stroke-emerald-400"
                strokeWidth="1.3"
              />
              <circle
                cx="152"
                cy="56"
                r="10"
                className="fill-rose-100 stroke-rose-500 dark:fill-rose-950/70 dark:stroke-rose-400"
                strokeWidth="1.3"
              />
              <path
                d="M38 23 L64 33 M38 53 L64 43 M142 23 L116 33 M142 53 L116 43"
                className="stroke-neutral-500 dark:stroke-neutral-400"
                strokeWidth="1.2"
              />
            </svg>
          </div>
          <div className="flex items-center justify-between gap-2 px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full bg-amber-500" />
              <span className="truncate text-[11px] font-medium text-foreground">
                Design system
              </span>
            </div>
            <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground">
              DS · 21 KB
            </span>
          </div>
        </div>

        {/* Quiet Invariant Card: Empty scenes stay hidden */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/90 bg-card/60 px-4 py-5 text-center">
          <span className="mb-1.5 inline-flex size-7 items-center justify-center rounded-full border border-border/80 bg-muted/60 font-mono text-[10px] text-muted-foreground">
            0 B
          </span>
          <p className="text-[11px] font-medium text-foreground/85">
            Empty scenes stay unlisted
          </p>
          <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
            Previews are written only when a canvas has live elements.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/75 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span>Backed by whiteboardPreviews</span>
        <span className="text-violet-700 dark:text-violet-300">
          Zero multi-MB scenes loaded
        </span>
      </div>
    </CreativeWindow>
  );
}

/**
 * 3. Rich Pages Mockup — TipTap document with heading, checklist, and embedded local
 * image asset card stored in IndexedDB (`pageAssets`).
 */
export function RichPagesMockup() {
  return (
    <CreativeWindow
      breadcrumb={
        <div className="flex min-w-0 items-center gap-1.5 text-[11px]">
          <span className="font-mono text-[9.5px] text-muted-foreground">
            WR
          </span>
          <span className="text-muted-foreground/50">/</span>
          <span className="text-muted-foreground">Pages</span>
          <span className="text-muted-foreground/50">/</span>
          <span className="truncate font-heading font-semibold text-foreground">
            Launch spec
          </span>
        </div>
      }
      rightSlot={
        <span className="inline-flex items-center gap-1.5">
          {/* Starred favorite badge */}
          <svg
            viewBox="0 0 14 14"
            fill="currentColor"
            className="size-3 text-amber-500 dark:text-amber-400"
          >
            <path d="M7 1.3 8.7 4.8l3.8.55-2.75 2.68.65 3.79L7 10.03l-3.4 1.79.65-3.79L1.5 5.35l3.8-.55L7 1.3Z" />
          </svg>
          <span className="rounded border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground">
            Unlocked
          </span>
        </span>
      }
    >
      {/* Compact TipTap Formatting Ribbon */}
      <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-3.5 py-1.5">
        <div className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
          <span className="rounded bg-card px-1.5 py-0.5 font-semibold text-foreground shadow-2xs ring-1 ring-border/70">
            H1
          </span>
          <span className="rounded px-1.5 py-0.5 font-bold">B</span>
          <span className="rounded px-1.5 py-0.5 italic">I</span>
          <span className="mx-0.5 h-3 w-px bg-border" />
          <span className="rounded px-1.5 py-0.5">Checklist</span>
          <span className="rounded bg-violet-500/12 px-1.5 py-0.5 font-medium text-violet-700 dark:bg-violet-400/20 dark:text-violet-300">
            Image
          </span>
        </div>
        <span className="hidden font-mono text-[9.5px] text-muted-foreground sm:inline">
          184 words
        </span>
      </div>

      {/* Document Body */}
      <div className="space-y-3 bg-card px-4 py-3.5 sm:px-5 sm:py-4">
        {/* Heading + lead copy */}
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-orange-500/15 text-orange-600 dark:bg-orange-400/20 dark:text-orange-300">
              <svg viewBox="0 0 14 14" fill="none" className="size-3">
                <path
                  d="M3.5 2.2h4.7L11 5v6.8a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M8 2.4V5h2.6"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
            </span>
            <h4 className="font-heading text-[14.5px] font-semibold tracking-tight text-foreground">
              Launch readiness spec
            </h4>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Final pass across offline caching, keyboard navigation, and static
            docs search before publishing the relaunch.
          </p>
        </div>

        {/* TipTap Task Checklist */}
        <div className="space-y-1.5 rounded-lg border border-border/65 bg-muted/20 p-2.5">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground line-through">
            <span className="flex size-3.5 shrink-0 items-center justify-center rounded-[4px] bg-emerald-500 text-white dark:bg-emerald-400 dark:text-neutral-950">
              <svg viewBox="0 0 10 10" fill="none" className="size-2.5">
                <path
                  d="m2.2 5.2 1.8 1.8 3.8-4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>Verify PWA precache stays within bundle budget</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground line-through">
            <span className="flex size-3.5 shrink-0 items-center justify-center rounded-[4px] bg-emerald-500 text-white dark:bg-emerald-400 dark:text-neutral-950">
              <svg viewBox="0 0 10 10" fill="none" className="size-2.5">
                <path
                  d="m2.2 5.2 1.8 1.8 3.8-4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>Audit WR-1 through WR-8 timeline date spans</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-medium text-foreground">
            <span className="size-3.5 shrink-0 rounded-[4px] border border-[var(--landing-accent)] bg-background" />
            <span>Download whole-workspace JSON backup before launch</span>
          </div>
        </div>

        {/* Embedded Local Image Asset Block (pageAssets Blob) */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/25">
          <div className="relative flex h-24 items-center justify-center bg-[var(--canvas-sky)]/55 px-4 dark:bg-[var(--canvas-sky)]/75">
            <svg viewBox="0 0 260 72" fill="none" className="h-16 w-full">
              {/* Miniature grid layout diagram embedded as local image */}
              <rect
                x="14"
                y="6"
                width="232"
                height="60"
                rx="7"
                className="fill-card stroke-border"
                strokeWidth="1.2"
              />
              <line
                x1="70"
                y1="6"
                x2="70"
                y2="66"
                className="stroke-border"
                strokeWidth="1"
              />
              <rect
                x="24"
                y="16"
                width="34"
                height="6"
                rx="2"
                className="fill-[#3E77FD]/75 dark:fill-[#6691F5]/80"
              />
              <rect
                x="24"
                y="28"
                width="36"
                height="4"
                rx="1.5"
                className="fill-muted-foreground/35"
              />
              <rect
                x="24"
                y="37"
                width="28"
                height="4"
                rx="1.5"
                className="fill-muted-foreground/35"
              />
              <rect
                x="82"
                y="16"
                width="46"
                height="40"
                rx="4"
                className="fill-muted/70 stroke-border"
                strokeWidth="1"
              />
              <rect
                x="136"
                y="16"
                width="46"
                height="40"
                rx="4"
                className="fill-muted/70 stroke-border"
                strokeWidth="1"
              />
              <rect
                x="190"
                y="16"
                width="46"
                height="40"
                rx="4"
                className="fill-muted/70 stroke-border"
                strokeWidth="1"
              />
              <rect
                x="88"
                y="24"
                width="34"
                height="12"
                rx="2.5"
                className="fill-[#3E77FD]/25 stroke-[#3E77FD]/60 dark:fill-[#6691F5]/25 dark:stroke-[#6691F5]/65"
                strokeWidth="1"
              />
              <rect
                x="142"
                y="24"
                width="34"
                height="16"
                rx="2.5"
                className="fill-violet-500/20 stroke-violet-500/50 dark:fill-violet-400/20"
                strokeWidth="1"
              />
              <rect
                x="196"
                y="24"
                width="34"
                height="10"
                rx="2.5"
                className="fill-emerald-500/20 stroke-emerald-500/55 dark:fill-emerald-400/25"
                strokeWidth="1"
              />
            </svg>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-card px-3 py-1.5 font-mono text-[9.5px] text-muted-foreground">
            <span className="flex items-center gap-1.5 text-foreground/85">
              <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              grid-layout-spec.png
            </span>
            <span>142 KB · pageAssets Blob</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border/75 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span>TipTap JSONContent · IndexedDB</span>
        <span>Referenced by assetId</span>
      </div>
    </CreativeWindow>
  );
}

/**
 * 4. Global Stickies Mockup — project-independent tinted scratch notes available
 * from anywhere in Nanoboard.
 */
export function GlobalStickiesMockup() {
  return (
    <CreativeWindow
      breadcrumb={
        <>
          <span className="size-2 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
          <span className="truncate font-heading text-xs font-semibold tracking-tight text-foreground">
            Stickies
          </span>
        </>
      }
      badge="Global"
      rightSlot={
        <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
          + New sticky
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-2.5 bg-muted/20 p-3 sm:grid-cols-2 sm:p-3.5">
        {/* Sticky 1: Butter / Amber */}
        <div className="flex flex-col justify-between rounded-xl border border-amber-400/45 bg-amber-100/75 p-3 shadow-2xs dark:border-amber-400/25 dark:bg-amber-950/45">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[11.5px] font-semibold text-amber-950 dark:text-amber-100">
                Friday release notes
              </span>
              <span className="size-1.5 rounded-full bg-amber-600/70 dark:bg-amber-300/80" />
            </div>
            <ul className="mt-2 space-y-1 text-[10.5px] leading-snug text-amber-950/80 dark:text-amber-100/80">
              <li>&bull; Check /docs static search index</li>
              <li>&bull; Verify offline PWA first load</li>
              <li>&bull; Sweep completed WR tasks</li>
            </ul>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-amber-500/20 pt-1.5 font-mono text-[9px] text-amber-900/65 dark:text-amber-200/65">
            <span>Pinned note</span>
            <span>2m ago</span>
          </div>
        </div>

        {/* Sticky 2: Sky / Blue */}
        <div className="flex flex-col justify-between rounded-xl border border-blue-400/40 bg-blue-100/65 p-3 shadow-2xs dark:border-blue-400/25 dark:bg-blue-950/45">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[11.5px] font-semibold text-blue-950 dark:text-blue-100">
                Quick shortcuts
              </span>
              <span className="size-1.5 rounded-full bg-blue-600/70 dark:bg-blue-300/80" />
            </div>
            <div className="mt-2 space-y-1.5 text-[10.5px] text-blue-950/85 dark:text-blue-100/85">
              <div className="flex items-center justify-between gap-2">
                <span>Search tasks</span>
                <Keycap
                  size="sm"
                  className="h-4 min-w-4 px-1 text-[9.5px] shadow-none"
                >
                  /
                </Keycap>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Filter board</span>
                <Keycap
                  size="sm"
                  className="h-4 min-w-4 px-1 text-[9.5px] shadow-none"
                >
                  f
                </Keycap>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Toggle sidebar</span>
                <Keycap
                  size="sm"
                  className="h-4 min-w-4 px-1 text-[9.5px] shadow-none"
                >
                  ⌘B
                </Keycap>
              </div>
            </div>
          </div>
          <div className="mt-3 border-t border-blue-500/20 pt-1.5 font-mono text-[9px] text-blue-900/65 dark:text-blue-200/65">
            Always handy
          </div>
        </div>

        {/* Sticky 3: Lavender / Violet */}
        <div className="flex flex-col justify-between rounded-xl border border-violet-400/40 bg-violet-100/65 p-3 shadow-2xs dark:border-violet-400/25 dark:bg-violet-950/45">
          <div>
            <span className="font-heading text-[11.5px] font-semibold text-violet-950 dark:text-violet-100">
              Whiteboard sketch idea
            </span>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-violet-950/80 dark:text-violet-100/80">
              Diagram how whole-workspace backups stay separate from
              Kaneo-compatible task transfer.
            </p>
          </div>
          <div className="mt-3 border-t border-violet-500/20 pt-1.5 font-mono text-[9px] text-violet-900/65 dark:text-violet-200/65">
            Scratchpad
          </div>
        </div>

        {/* Sticky 4: Mint / Emerald */}
        <div className="flex flex-col justify-between rounded-xl border border-emerald-400/40 bg-emerald-100/65 p-3 shadow-2xs dark:border-emerald-400/25 dark:bg-emerald-950/45">
          <div>
            <span className="font-heading text-[11.5px] font-semibold text-emerald-950 dark:text-emerald-100">
              Weekend reading
            </span>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-emerald-950/80 dark:text-emerald-100/80">
              IndexedDB storage quotas, Dexie live queries, and static PWA
              caching strategies.
            </p>
          </div>
          <div className="mt-3 border-t border-emerald-500/20 pt-1.5 font-mono text-[9px] text-emerald-900/65 dark:text-emerald-200/65">
            Not tied to any project
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/75 bg-muted/25 px-3.5 py-2 font-mono text-[9.5px] text-muted-foreground">
        <span>4 global stickies · Project-independent</span>
        <span>Stored locally</span>
      </div>
    </CreativeWindow>
  );
}

const CREATIVE_SURFACE_TABS: readonly FeatureShowcaseTab[] = [
  {
    id: "whiteboard",
    title: "Excalidraw whiteboard",
    description:
      "Each project includes one freeform Excalidraw canvas for architecture diagrams, wireframes, and rough flows — saved atomically as a single local scene triple.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <rect
          x="2"
          y="2.5"
          width="5"
          height="4.5"
          rx="1.1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <circle
          cx="11.75"
          cy="11.25"
          r="2.5"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M7.2 4.75c2.2 0 3.2 1.2 3.7 3.2"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M2.5 12c1.2-1.4 2.3 1.4 3.5 0"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of a per-project Excalidraw whiteboard showing connected architecture nodes, selection handles, and toolbar",
    mockup: <ExcalidrawWhiteboardMockup />,
  },
  {
    id: "gallery",
    title: "Whiteboard gallery previews",
    description:
      "Jump to any active project sketch from /whiteboard. Lightweight thumbnail previews load instantly from whiteboardPreviews without touching multi-MB scenes.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <rect
          x="2"
          y="2.5"
          width="5"
          height="4.5"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <rect
          x="9"
          y="2.5"
          width="5"
          height="4.5"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <rect
          x="2"
          y="9"
          width="5"
          height="4.5"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <rect
          x="9"
          y="9"
          width="5"
          height="4.5"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's Whiteboard gallery listing lightweight project thumbnail previews from whiteboardPreviews",
    mockup: <WhiteboardGalleryMockup />,
  },
  {
    id: "pages",
    title: "Rich pages & local images",
    description:
      "Draft specs, checklists, and project notes in a TipTap rich text editor. Embedded images are stored locally as IndexedDB page assets referenced by ID.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <path
          d="M4 2.25h5.25L12.5 5.5v7.75a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M5.5 8.5h5M5.5 11h3.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of a Nanoboard TipTap rich page with a heading, checklist, and an embedded local image stored in IndexedDB pageAssets",
    mockup: <RichPagesMockup />,
  },
  {
    id: "stickies",
    title: "Global stickies",
    description:
      "Keep project-independent scratch notes in tinted cards for quick reminders, commands, or half-formed ideas that do not belong inside a single project.",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" className="size-4">
        <path
          d="M3 2.5h10a1 1 0 0 1 1 1v6.75L10.25 14H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M10 14v-3a1 1 0 0 1 1-1h3"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    ),
    mockupLabel:
      "Coded preview of Nanoboard's global Stickies board showing four project-independent tinted scratch notes",
    mockup: <GlobalStickiesMockup />,
  },
];

export interface CreativeSurfacesShowcaseProps {
  headingId?: string;
}

/**
 * Interactive Showcase 2 island — Whiteboard, Pages & Stickies (`media-left` on lavender).
 */
export function CreativeSurfacesShowcase({
  headingId = "creative-surfaces-heading",
}: CreativeSurfacesShowcaseProps) {
  return (
    <FeatureShowcase
      eyebrow="Whiteboard, pages & stickies"
      heading="Sketch flows, write specs, jot quick notes."
      headingId={headingId}
      subtitle="Pair structured tasks with a per-project Excalidraw whiteboard, TipTap rich pages with local image assets, and global stickies that live outside any project."
      direction="media-left"
      canvasTone="lavender"
      tabs={CREATIVE_SURFACE_TABS}
      tablistLabel="Whiteboard, pages, and stickies surfaces"
    />
  );
}
