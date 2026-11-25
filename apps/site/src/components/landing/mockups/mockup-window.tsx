import type { ReactNode } from "react";
import { clsx } from "clsx";

export type MockupWindowTone = "sky" | "lavender" | "mint";

const WINDOW_SHADOW_BY_TONE: Record<MockupWindowTone, string> = {
  sky: "shadow-[0_22px_52px_-22px_rgba(23,78,207,0.22),0_4px_14px_-4px_rgba(15,23,42,0.08)]",
  lavender:
    "shadow-[0_22px_52px_-22px_rgba(91,59,196,0.2),0_4px_14px_-4px_rgba(15,23,42,0.08)]",
  mint: "shadow-[0_22px_52px_-22px_rgba(16,110,75,0.22),0_4px_14px_-4px_rgba(15,23,42,0.08)]",
};

const DEFAULT_DOT_BY_TONE: Record<MockupWindowTone, string> = {
  sky: "bg-[var(--landing-accent)]",
  lavender: "bg-violet-500 dark:bg-violet-400",
  mint: "bg-emerald-500 dark:bg-emerald-400",
};

export interface MockupWindowProps {
  /** Custom leading header content; replaces default status dot + title when provided */
  headerStart?: ReactNode;
  /** Default window title rendered beside the tone dot when `headerStart` is omitted */
  title?: string;
  /** Optional monospace badge beside the title or `headerStart` (e.g. "WR", "JSON v1") */
  badge?: string;
  /** Optional trailing controls (surface switcher, status pills, actions) */
  rightSlot?: ReactNode;
  /** Subtle ambient shadow tint paired with the enclosing pastel showcase canvas */
  tone?: MockupWindowTone;
  children: ReactNode;
}

/**
 * Shared decorative window chrome framing every coded landing-page UI mockup.
 * Marked `aria-hidden="true"` because each enclosing showcase region exposes
 * a concise screen-reader description via `<p className="sr-only">`.
 */
export function MockupWindow({
  headerStart,
  title,
  badge,
  rightSlot,
  tone = "sky",
  children,
}: MockupWindowProps) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        "w-full overflow-hidden rounded-[14px] border border-[var(--landing-rail-strong)] bg-card select-none dark:border-white/12 dark:shadow-[0_26px_64px_-20px_rgba(0,0,0,0.84)]",
        WINDOW_SHADOW_BY_TONE[tone],
      )}
    >
      {/* Compact Nanoboard window chrome bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-3 py-2 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          {headerStart ?? (
            <>
              <span
                className={clsx(
                  "size-2 shrink-0 rounded-full",
                  DEFAULT_DOT_BY_TONE[tone],
                )}
              />
              {title && (
                <span className="truncate font-heading text-xs font-semibold tracking-tight text-foreground">
                  {title}
                </span>
              )}
            </>
          )}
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
