import type { ReactNode } from "react";
import {
  ArrowRight,
  ChevronRight,
  ChevronsUpDown,
  Circle,
  Diamond,
  FileText,
  Folder,
  Hand,
  Image as ImageIcon,
  Layers,
  Link2,
  LockOpen,
  MoreHorizontal,
  MousePointer2,
  PanelLeft,
  Pencil,
  Rocket,
  Search,
  SplinePointer,
  Square,
  Star,
  StickyNote,
  Type,
} from "lucide-react";
import {
  FeatureShowcase,
  type FeatureShowcaseTab,
} from "@/components/landing/feature-showcase";

/* -------------------------------------------------------------------------- */
/* Real apps/web window frame matching ProjectLayout & Gallery/Sticky headers */
/* -------------------------------------------------------------------------- */

function AppFrame({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-xl border border-border/90 bg-background shadow-[0_18px_44px_-22px_rgba(91,59,196,0.2),0_2px_10px_-2px_rgba(15,23,42,0.08)] select-none dark:border-white/12 dark:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.82)]"
    >
      <div className="flex h-10 items-center justify-between gap-2 border-b border-border/80 bg-background px-3">
        {header}
      </div>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Per-project Excalidraw Whiteboard — mirrors ProjectLayout + Excalidraw  */
/* -------------------------------------------------------------------------- */

function ExcalidrawWhiteboardMockup() {
  const tools = [
    { icon: Hand, active: false },
    { icon: MousePointer2, active: true },
    { icon: Square, active: false },
    { icon: Diamond, active: false },
    { icon: Circle, active: false },
    { icon: ArrowRight, active: false },
    { icon: Pencil, active: false },
    { icon: Type, active: false },
  ];

  return (
    <AppFrame
      header={
        <>
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            <PanelLeft className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="h-3.5 w-px bg-border/80" />
            <span className="truncate text-[11px] font-semibold text-card-foreground">
              Website relaunch
            </span>
            <ChevronRight className="size-3 shrink-0 text-muted-foreground/60" />
            <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium text-foreground">
              Whiteboard
              <ChevronsUpDown className="size-2.5 text-foreground/65" />
            </span>
          </div>
          <span className="font-mono text-[9.5px] text-muted-foreground">
            Saved locally
          </span>
        </>
      }
    >
      <div className="relative h-[276px] overflow-hidden bg-white dark:bg-[#121212]">
        {/* Floating Excalidraw toolbar pill */}
        <div className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-border/80 bg-card/95 p-1 shadow-sm backdrop-blur-sm">
          {tools.map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <span
                key={idx}
                className={
                  tool.active
                    ? "flex size-6 items-center justify-center rounded-md bg-brand-100 text-brand-900 dark:bg-brand-900 dark:text-brand-100"
                    : "flex size-6 items-center justify-center rounded-md text-muted-foreground"
                }
              >
                <Icon className="size-3" />
              </span>
            );
          })}
        </div>

        {/* Crisp Excalidraw-style vector diagram */}
        <svg
          viewBox="0 0 460 276"
          fill="none"
          className="size-full text-foreground"
        >
          {/* Node 1: Browser IndexedDB */}
          <rect
            x="32"
            y="96"
            width="124"
            height="68"
            rx="10"
            className="fill-[#e8f0fe] stroke-[#174ecf] dark:fill-[#1b2742] dark:stroke-[#6691f5]"
            strokeWidth="1.6"
          />
          <text
            x="94"
            y="126"
            textAnchor="middle"
            className="fill-foreground font-sans text-[11px] font-semibold"
          >
            IndexedDB
          </text>
          <text
            x="94"
            y="143"
            textAnchor="middle"
            className="fill-muted-foreground font-mono text-[9px]"
          >
            Dexie · local
          </text>

          {/* Arrow 1 -> 2 */}
          <path
            d="M156 116 C186 106, 198 100, 224 94"
            className="stroke-foreground/65"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M218 89 L226 94 L220 100"
            className="stroke-foreground/65"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Arrow 1 -> 3 */}
          <path
            d="M156 144 C186 154, 198 164, 224 172"
            className="stroke-foreground/65"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M220 166 L226 172 L218 177"
            className="stroke-foreground/65"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Node 2: Work surfaces */}
          <rect
            x="230"
            y="64"
            width="184"
            height="56"
            rx="10"
            className="fill-[#e6f5ee] stroke-[#16a34a] dark:fill-[#142b22] dark:stroke-[#4ade80]"
            strokeWidth="1.6"
          />
          <text
            x="322"
            y="89"
            textAnchor="middle"
            className="fill-foreground font-sans text-[11px] font-semibold"
          >
            Board · List · Calendar · Timeline
          </text>
          <text
            x="322"
            y="105"
            textAnchor="middle"
            className="fill-muted-foreground font-mono text-[9px]"
          >
            live Dexie queries
          </text>

          {/* Node 3: Whiteboard & Pages */}
          <rect
            x="230"
            y="150"
            width="184"
            height="56"
            rx="10"
            className="fill-[#f0ecfc] stroke-[#7c3aed] dark:fill-[#241b3b] dark:stroke-[#a78bfa]"
            strokeWidth="1.6"
          />
          <text
            x="322"
            y="175"
            textAnchor="middle"
            className="fill-foreground font-sans text-[11px] font-semibold"
          >
            Whiteboard &amp; Pages
          </text>
          <text
            x="322"
            y="191"
            textAnchor="middle"
            className="fill-muted-foreground font-mono text-[9px]"
          >
            scene triple + pageAssets
          </text>
        </svg>

        {/* Bottom-left Excalidraw zoom pill */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-md border border-border/80 bg-card/95 px-2 py-1 font-mono text-[10px] text-muted-foreground shadow-2xs">
          <span>−</span>
          <span className="text-foreground">100%</span>
          <span>+</span>
        </div>
      </div>
    </AppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Whiteboard Gallery — mirrors gallery-header.tsx + gallery-card.tsx      */
/* -------------------------------------------------------------------------- */

function WhiteboardGalleryMockup() {
  return (
    <AppFrame
      header={
        <div className="flex items-center gap-1.5 text-xs">
          <PanelLeft className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="h-3.5 w-px bg-border/80" />
          <SplinePointer className="size-3.5 shrink-0 text-foreground" />
          <span className="text-xs font-semibold text-card-foreground">
            Whiteboard
          </span>
        </div>
      }
    >
      {/* Pure 2-column GalleryCard grid (`rounded-lg border border-border`) */}
      <div className="grid grid-cols-1 gap-3 bg-background p-3.5 sm:grid-cols-2">
        {/* GalleryCard 1: Website relaunch */}
        <div className="flex flex-col overflow-hidden rounded-lg border border-border">
          <div className="flex aspect-video w-full items-center justify-center bg-white p-3 dark:bg-[#161616]">
            <svg viewBox="0 0 180 100" fill="none" className="size-full">
              <rect
                x="12"
                y="32"
                width="48"
                height="32"
                rx="6"
                className="fill-[#e8f0fe] stroke-[#174ecf] dark:fill-[#1b2742] dark:stroke-[#6691f5]"
                strokeWidth="1.5"
              />
              <path
                d="M60 48 L96 34 M60 48 L96 66"
                className="stroke-foreground/55"
                strokeWidth="1.4"
              />
              <rect
                x="98"
                y="18"
                width="68"
                height="26"
                rx="6"
                className="fill-[#e6f5ee] stroke-[#16a34a] dark:fill-[#142b22] dark:stroke-[#4ade80]"
                strokeWidth="1.5"
              />
              <rect
                x="98"
                y="54"
                width="68"
                height="26"
                rx="6"
                className="fill-[#f0ecfc] stroke-[#7c3aed] dark:fill-[#241b3b] dark:stroke-[#a78bfa]"
                strokeWidth="1.5"
              />
            </svg>
          </div>
          <div className="flex items-center gap-2 bg-accent px-3 py-2.5">
            <Rocket className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate text-xs font-medium text-foreground">
              Website relaunch
            </span>
          </div>
        </div>

        {/* GalleryCard 2: Mobile app */}
        <div className="flex flex-col overflow-hidden rounded-lg border border-border">
          <div className="flex aspect-video w-full items-center justify-center bg-white p-3 dark:bg-[#161616]">
            <svg viewBox="0 0 180 100" fill="none" className="size-full">
              <rect
                x="16"
                y="16"
                width="44"
                height="68"
                rx="8"
                className="fill-[#fcefe4] stroke-[#ea580c] dark:fill-[#2b1d14] dark:stroke-[#fb923c]"
                strokeWidth="1.5"
              />
              <line
                x1="24"
                y1="32"
                x2="52"
                y2="32"
                className="stroke-foreground/35"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="24"
                y1="44"
                x2="46"
                y2="44"
                className="stroke-foreground/25"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M62 50 L98 50"
                className="stroke-foreground/55"
                strokeWidth="1.4"
              />
              <circle
                cx="132"
                cy="50"
                r="26"
                className="fill-[#e8f0fe] stroke-[#174ecf] dark:fill-[#1b2742] dark:stroke-[#6691f5]"
                strokeWidth="1.5"
              />
            </svg>
          </div>
          <div className="flex items-center gap-2 bg-accent px-3 py-2.5">
            <Folder className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate text-xs font-medium text-foreground">
              Mobile app
            </span>
          </div>
        </div>
      </div>

      {/* Lightweight preview table note */}
      <div className="flex items-center justify-between border-t border-border/70 bg-muted/25 px-3.5 py-2 text-[10px] text-muted-foreground">
        <span className="font-mono">whiteboardPreviews</span>
        <span>Loads thumbnails without multi-MB scenes</span>
      </div>
    </AppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Rich Pages — mirrors ProjectLayout + PageDetailHeaderActions + TipTap   */
/* -------------------------------------------------------------------------- */

function RichPagesMockup() {
  return (
    <AppFrame
      header={
        <>
          <div className="flex min-w-0 items-center gap-1 text-xs">
            <PanelLeft className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="mx-0.5 h-3.5 w-px bg-border/80" />
            <span className="hidden truncate text-[11px] font-semibold text-card-foreground sm:inline">
              Website relaunch
            </span>
            <ChevronRight className="hidden size-3 shrink-0 text-muted-foreground/60 sm:inline" />
            <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground">
              Pages
              <ChevronsUpDown className="size-2.5 opacity-65" />
            </span>
            <ChevronRight className="size-3 shrink-0 text-muted-foreground/60" />
            <span className="truncate text-[11px] font-medium text-foreground">
              Launch checklist
            </span>
          </div>

          {/* Real PageDetailHeaderActions */}
          <div className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <LockOpen className="size-3.5" />
            <Link2 className="size-3.5" />
            <Star className="size-3.5 fill-amber-400 text-amber-500" />
            <MoreHorizontal className="size-3.5" />
          </div>
        </>
      }
    >
      <div className="space-y-3 bg-background px-5 py-4 sm:px-7">
        {/* Page icon + H1 title */}
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/50 text-foreground">
            <FileText className="size-4" />
          </span>
          <span className="font-heading text-base font-semibold tracking-tight text-foreground">
            Launch checklist
          </span>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Notes, specs, and local image assets stay attached to the project and
          save automatically as lossless TipTap JSON.
        </p>

        {/* TipTap TaskList */}
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground line-through">
            <span className="flex size-3.5 items-center justify-center rounded-[4px] bg-primary text-[9px] text-primary-foreground">
              ✓
            </span>
            <span>Verify offline PWA install &amp; IndexedDB seed</span>
          </div>
          <div className="flex items-center gap-2 text-foreground">
            <span className="size-3.5 rounded-[4px] border border-border bg-background" />
            <span>Attach final Swiss-grid architecture diagram</span>
          </div>
        </div>

        {/* Embedded local pageAssets image block */}
        <div className="overflow-hidden rounded-lg border border-border/80 bg-muted/30">
          <div className="flex items-center justify-between border-b border-border/60 px-3 py-1.5 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
              <ImageIcon className="size-3 text-muted-foreground" />
              swiss-grid-spec.png
            </span>
            <span className="font-mono text-[9.5px]">
              pageAssets · 142 KB Blob
            </span>
          </div>
          <div className="flex h-16 items-center justify-center gap-2 px-4">
            <div className="h-8 w-20 rounded border border-border bg-card" />
            <div className="h-8 flex-1 rounded border border-[var(--landing-accent)]/35 bg-[var(--canvas-sky)]" />
            <div className="h-8 w-16 rounded border border-border bg-card" />
          </div>
        </div>
      </div>
    </AppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Global Stickies — mirrors StickyHeader + rounded-sm StickyCard          */
/* -------------------------------------------------------------------------- */

function GlobalStickiesMockup() {
  return (
    <AppFrame
      header={
        <>
          <div className="flex items-center gap-1.5 text-xs">
            <PanelLeft className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="h-3.5 w-px bg-border/80" />
            <StickyNote className="size-3.5 shrink-0 text-foreground" />
            <span className="text-xs font-semibold text-card-foreground">
              Stickies
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground">
              <Search className="size-3.5" />
            </span>
            <span className="inline-flex h-6 items-center rounded-md bg-primary px-2.5 text-[10.5px] font-medium text-primary-foreground">
              Add sticky
            </span>
          </div>
        </>
      }
    >
      {/* Real masonry-style rounded-sm StickyCards using apps/web exact editor color tokens */}
      <div className="grid grid-cols-1 gap-2.5 bg-background p-3.5 sm:grid-cols-2">
        <div className="space-y-2.5">
          {/* Orange sticky (#ffe3cd / #583e2a) */}
          <div className="rounded-sm bg-[#ffe3cd] p-3 text-xs text-neutral-900 dark:bg-[#583e2a] dark:text-neutral-100">
            <p className="font-medium">Release day reminders</p>
            <ul className="mt-1.5 space-y-1 text-[11px] opacity-85">
              <li>• Tag v1.4 on GitHub</li>
              <li>• Test whole-workspace JSON restore</li>
              <li>• Update docs changelog</li>
            </ul>
          </div>

          {/* Green sticky (#c3f0de / #1d4a3b) */}
          <div className="rounded-sm bg-[#c3f0de] p-3 text-xs text-neutral-900 dark:bg-[#1d4a3b] dark:text-neutral-100">
            <p className="font-medium">Keyboard shortcuts</p>
            <p className="mt-1 font-mono text-[10.5px] opacity-85">
              / search · f filter · ⌘B sidebar
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {/* Light blue sticky (#c5eff9 / #18414e) */}
          <div className="rounded-sm bg-[#c5eff9] p-3 text-xs text-neutral-900 dark:bg-[#18414e] dark:text-neutral-100">
            <p className="font-medium">Not tied to any project</p>
            <p className="mt-1 text-[11px] leading-relaxed opacity-85">
              Jot down quick scratch notes, meeting links, or rough ideas before
              turning them into tasks.
            </p>
          </div>

          {/* Purple sticky (#e3d8fd / #3d2f5e) */}
          <div className="rounded-sm bg-[#e3d8fd] p-3 text-xs text-neutral-900 dark:bg-[#3d2f5e] dark:text-neutral-100">
            <p className="font-medium">Design check</p>
            <p className="mt-1 text-[11px] opacity-85">
              Confirm Swiss hairlines + dark-mode sticky contrast.
            </p>
          </div>
        </div>
      </div>
    </AppFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Creative Surfaces Showcase Section Wrapper (hydrated island)               */
/* -------------------------------------------------------------------------- */

const CREATIVE_SURFACE_TABS: readonly FeatureShowcaseTab[] = [
  {
    id: "whiteboard",
    title: "Excalidraw whiteboard",
    description:
      "Every project includes one freeform Excalidraw scene for architecture diagrams, wireframes, and rough flows — saved atomically to IndexedDB as a single scene triple.",
    icon: <SplinePointer className="size-4" />,
    mockupLabel:
      "Nanoboard per-project Excalidraw whiteboard with floating toolbar and vector architecture diagram.",
    mockup: <ExcalidrawWhiteboardMockup />,
  },
  {
    id: "gallery",
    title: "Whiteboard gallery previews",
    description:
      "Browse every project with a non-empty drawing from the /whiteboard gallery. Lightweight preview thumbnails load instantly without pulling multi-megabyte scene rows.",
    icon: <Layers className="size-4" />,
    mockupLabel:
      "Nanoboard Whiteboard gallery showing thumbnail preview cards for Website relaunch and Mobile app.",
    mockup: <WhiteboardGalleryMockup />,
  },
  {
    id: "pages",
    title: "Rich pages & local image assets",
    description:
      "Write structured project docs in a distraction-free TipTap editor with checklists, formatting, and embedded image blobs stored locally in IndexedDB.",
    icon: <FileText className="size-4" />,
    mockupLabel:
      "Nanoboard rich Page editor showing Launch checklist document with tasks and a local pageAssets image block.",
    mockup: <RichPagesMockup />,
  },
  {
    id: "stickies",
    title: "Global stickies",
    description:
      "Capture project-independent scratch notes on a color-coded masonry board whenever an idea strikes — always one click away in the sidebar.",
    icon: <StickyNote className="size-4" />,
    mockupLabel:
      "Nanoboard global Stickies board showing color-coded scratch notes in a masonry grid.",
    mockup: <GlobalStickiesMockup />,
  },
];

export function CreativeSurfacesShowcase({
  headingId,
}: {
  headingId?: string;
}) {
  return (
    <FeatureShowcase
      eyebrow="Whiteboard, pages & stickies"
      heading="Think visually, write deeply, jot quickly."
      headingId={headingId}
      subtitle="Pair structured tasks with a per-project Excalidraw whiteboard, TipTap rich pages with local image assets, and global stickies for everything in between."
      direction="media-left"
      canvasTone="lavender"
      tabs={CREATIVE_SURFACE_TABS}
      tablistLabel="Whiteboard, pages, and stickies"
    />
  );
}
