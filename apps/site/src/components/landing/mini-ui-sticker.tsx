import { clsx } from "clsx";

export type MiniUiStickerVariant =
  "board" | "timeline" | "whiteboard" | "sticky" | "page" | "local-check";

export interface MiniUiStickerProps {
  variant: MiniUiStickerVariant;
  size?: "inline" | "sm" | "md" | "lg";
  tilt?: "none" | "left" | "right";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MiniUiStickerProps["size"]>, string> = {
  inline:
    "mx-[0.06em] inline-flex h-[0.86em] w-[0.98em] align-[-0.14em] rounded-[0.22em] p-[0.08em]",
  sm: "inline-flex h-8 w-9 rounded-lg p-1",
  md: "inline-flex h-11 w-12 rounded-xl p-1.5",
  lg: "inline-flex h-14 w-16 rounded-2xl p-2",
};

const TILT_CLASSES: Record<NonNullable<MiniUiStickerProps["tilt"]>, string> = {
  none: "",
  left: "-rotate-[3.5deg] hover:rotate-0",
  right: "rotate-[3.5deg] hover:rotate-0",
};

const SURFACE_CLASSES: Record<MiniUiStickerVariant, string> = {
  board: "bg-[var(--canvas-sky)]",
  timeline: "bg-[var(--canvas-mint)]",
  whiteboard: "bg-[var(--canvas-lavender)]",
  sticky: "bg-[var(--canvas-butter)]",
  page: "bg-[var(--canvas-peach)]",
  "local-check": "bg-[var(--canvas-sky)]",
};

function StickerGlyph({ variant }: { variant: MiniUiStickerVariant }) {
  switch (variant) {
    case "board":
      return (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Three compact Kanban columns */}
          <rect
            x="1.5"
            y="2"
            width="9.5"
            height="26"
            rx="2.5"
            className="fill-white/80 stroke-black/8 dark:fill-white/8 dark:stroke-white/12"
            strokeWidth="1"
          />
          <rect
            x="13.25"
            y="2"
            width="9.5"
            height="26"
            rx="2.5"
            className="fill-white/80 stroke-black/8 dark:fill-white/8 dark:stroke-white/12"
            strokeWidth="1"
          />
          <rect
            x="25"
            y="2"
            width="9.5"
            height="26"
            rx="2.5"
            className="fill-white/65 stroke-black/8 dark:fill-white/6 dark:stroke-white/10"
            strokeWidth="1"
          />
          {/* Column 1 cards */}
          <rect
            x="3.5"
            y="5"
            width="5.5"
            height="5"
            rx="1.2"
            className="fill-neutral-800/80 dark:fill-neutral-200/80"
          />
          <rect
            x="3.5"
            y="12"
            width="5.5"
            height="7"
            rx="1.2"
            className="fill-neutral-400/55 dark:fill-neutral-400/35"
          />
          {/* Column 2 highlighted brand blue active card */}
          <rect
            x="15.25"
            y="5"
            width="5.5"
            height="8.5"
            rx="1.2"
            className="fill-[#3E77FD] dark:fill-[#6691F5]"
          />
          <rect
            x="15.25"
            y="15.5"
            width="5.5"
            height="5"
            rx="1.2"
            className="fill-neutral-400/55 dark:fill-neutral-400/35"
          />
          {/* Column 3 done card */}
          <rect
            x="27"
            y="5"
            width="5.5"
            height="5.5"
            rx="1.2"
            className="fill-emerald-500/80 dark:fill-emerald-400/80"
          />
        </svg>
      );

    case "timeline":
      return (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Subtle day-grid vertical ticks */}
          <line
            x1="9"
            y1="3"
            x2="9"
            y2="27"
            className="stroke-black/10 dark:stroke-white/12"
            strokeWidth="1"
          />
          <line
            x1="18"
            y1="3"
            x2="18"
            y2="27"
            className="stroke-black/10 dark:stroke-white/12"
            strokeWidth="1"
          />
          <line
            x1="27"
            y1="3"
            x2="27"
            y2="27"
            className="stroke-black/10 dark:stroke-white/12"
            strokeWidth="1"
          />
          {/* Gantt-style task bars */}
          <rect
            x="3"
            y="6"
            width="15"
            height="4.5"
            rx="2.25"
            className="fill-emerald-600/85 dark:fill-emerald-400/85"
          />
          <rect
            x="11"
            y="13"
            width="17"
            height="4.5"
            rx="2.25"
            className="fill-[#3E77FD] dark:fill-[#6691F5]"
          />
          <rect
            x="17"
            y="20"
            width="15"
            height="4.5"
            rx="2.25"
            className="fill-amber-500/85 dark:fill-amber-400/85"
          />
          {/* Today marker line */}
          <line
            x1="20"
            y1="4"
            x2="20"
            y2="27"
            className="stroke-[#174ECF] dark:stroke-[#85A6F4]"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle
            cx="20"
            cy="3.75"
            r="2"
            className="fill-[#174ECF] dark:fill-[#85A6F4]"
          />
        </svg>
      );

    case "whiteboard":
      return (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Left node rectangle */}
          <rect
            x="3"
            y="5"
            width="11"
            height="8.5"
            rx="2.2"
            className="fill-white/90 stroke-violet-600 dark:fill-violet-950/80 dark:stroke-violet-400"
            strokeWidth="1.5"
          />
          {/* Right node circle */}
          <circle
            cx="28"
            cy="19.5"
            r="5"
            className="fill-white/90 stroke-[#3E77FD] dark:fill-blue-950/80 dark:stroke-[#6691F5]"
            strokeWidth="1.5"
          />
          {/* Curved Excalidraw-style connector arrow */}
          <path
            d="M14.5 9.5 C21 9.5, 22.5 13, 23 16"
            className="stroke-neutral-700 dark:stroke-neutral-200"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M20.6 14.3 L23.2 16.4 L24.8 13.5"
            className="stroke-neutral-700 dark:stroke-neutral-200"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Freeform sketch squiggle */}
          <path
            d="M4.5 22.5 C7 19.5, 9.5 25, 12 22 C14 19.8, 15.5 23.2, 17.5 21.5"
            className="stroke-violet-500 dark:stroke-violet-300"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case "sticky":
      return (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Sticky note sheet with dog-ear corner */}
          <path
            d="M5 3.5 H28.5 C29.88 3.5 31 4.62 31 6 V20.5 L24.5 27 H7.5 C6.12 27 5 25.88 5 24.5 V6 C5 4.62 6.12 3.5 7.5 3.5 Z"
            className="fill-amber-200/90 stroke-amber-600/45 dark:fill-amber-400/25 dark:stroke-amber-300/45"
            strokeWidth="1.2"
          />
          {/* Folded bottom-right corner */}
          <path
            d="M24.5 27 V22 C24.5 21.17 25.17 20.5 26 20.5 H31 L24.5 27 Z"
            className="fill-amber-300/95 stroke-amber-600/40 dark:fill-amber-300/35 dark:stroke-amber-300/45"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Note lines */}
          <rect
            x="9"
            y="8.5"
            width="14"
            height="2.2"
            rx="1.1"
            className="fill-amber-900/75 dark:fill-amber-100/80"
          />
          <rect
            x="9"
            y="13.5"
            width="17"
            height="2"
            rx="1"
            className="fill-amber-900/45 dark:fill-amber-100/50"
          />
          <rect
            x="9"
            y="18"
            width="11"
            height="2"
            rx="1"
            className="fill-amber-900/45 dark:fill-amber-100/50"
          />
        </svg>
      );

    case "page":
      return (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Document card */}
          <rect
            x="5.5"
            y="2.5"
            width="25"
            height="25"
            rx="3.5"
            className="fill-white/95 stroke-orange-500/35 dark:fill-neutral-900/90 dark:stroke-orange-300/35"
            strokeWidth="1.2"
          />
          {/* Page icon + title */}
          <rect
            x="9.5"
            y="6.5"
            width="4.5"
            height="4.5"
            rx="1.2"
            className="fill-orange-500/85 dark:fill-orange-400/85"
          />
          <rect
            x="16"
            y="7.6"
            width="10.5"
            height="2.4"
            rx="1.2"
            className="fill-neutral-800/85 dark:fill-neutral-100/85"
          />
          {/* Checklist row */}
          <rect
            x="9.5"
            y="14"
            width="3.5"
            height="3.5"
            rx="0.9"
            className="fill-[#3E77FD] dark:fill-[#6691F5]"
          />
          <rect
            x="15"
            y="14.9"
            width="11.5"
            height="1.9"
            rx="0.95"
            className="fill-neutral-500/60 dark:fill-neutral-400/60"
          />
          {/* Body line */}
          <rect
            x="9.5"
            y="20.5"
            width="15"
            height="1.9"
            rx="0.95"
            className="fill-neutral-400/55 dark:fill-neutral-500/65"
          />
        </svg>
      );

    case "local-check":
      return (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Browser / IndexedDB local cylinder */}
          <ellipse
            cx="16"
            cy="8"
            rx="9"
            ry="3.2"
            className="fill-white/90 stroke-[#174ECF] dark:fill-blue-950/90 dark:stroke-[#6691F5]"
            strokeWidth="1.4"
          />
          <path
            d="M7 8 V20.5 C7 22.3 11 23.7 16 23.7 C17.6 23.7 19.1 23.5 20.4 23.2"
            className="stroke-[#174ECF] dark:stroke-[#6691F5]"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M25 8 V14"
            className="stroke-[#174ECF] dark:stroke-[#6691F5]"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M7 14.2 C7 16 11 17.4 16 17.4 C17.5 17.4 18.9 17.2 20.1 17"
            className="stroke-[#174ECF]/65 dark:stroke-[#6691F5]/75"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Emerald check seal */}
          <circle
            cx="26"
            cy="20.5"
            r="6"
            className="fill-emerald-500 dark:fill-emerald-400"
          />
          <path
            d="M23.3 20.6 L25.1 22.4 L28.9 18.6"
            className="stroke-white dark:stroke-neutral-950"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function MiniUiSticker({
  variant,
  size = "md",
  tilt = "none",
  className,
}: MiniUiStickerProps) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "landing-motion shrink-0 items-center justify-center border border-black/10 shadow-[0_2px_6px_rgba(15,23,42,0.08),0_1px_2px_rgba(15,23,42,0.05)] transition-transform duration-200 dark:border-white/15 dark:shadow-[0_4px_12px_rgba(0,0,0,0.45)]",
        SIZE_CLASSES[size],
        SURFACE_CLASSES[variant],
        TILT_CLASSES[tilt],
        className,
      )}
    >
      <StickerGlyph variant={variant} />
    </span>
  );
}
