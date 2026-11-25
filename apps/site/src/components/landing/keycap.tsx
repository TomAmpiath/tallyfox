import type { ReactNode } from "react";
import { clsx } from "clsx";

export interface KeycapProps {
  children: ReactNode;
  size?: "sm" | "md";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<KeycapProps["size"]>, string> = {
  sm: "h-5 min-w-5 px-1.5 text-[11px]",
  md: "h-6 min-w-6 px-2 text-xs",
};

/**
 * Tactile monospace keyboard keycap primitive.
 * Only use for real Nanoboard shortcuts: `/`, `f`, `⌘B`, `⌘↵`.
 */
export function Keycap({ children, size = "sm", className }: KeycapProps) {
  return (
    <kbd
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-[5px] border border-[var(--landing-rail-strong)] bg-background font-mono leading-none font-medium text-foreground/90 shadow-[0_1.5px_0_0_var(--landing-rail-strong)] select-none",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {children}
    </kbd>
  );
}
