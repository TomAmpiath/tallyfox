import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { clsx } from "clsx";
import { Keycap } from "@/components/landing/keycap";

export type ShowcaseDirection = "media-right" | "media-left";

export type ShowcaseCanvasTone =
  "sky" | "lavender" | "mint" | "peach" | "butter";

export interface FeatureShowcaseTab {
  /** Stable unique identifier within this showcase */
  id: string;
  /** Tab label rendered in the clickable accordion row */
  title: string;
  /** Concise explanation expanded when the tab is active */
  description: string;
  /** Optional real Nanoboard keyboard shortcuts (ONLY `/`, `f`, `⌘B`, `⌘↵`) */
  keycaps?: readonly string[];
  /** Optional short monospace metadata badge */
  badge?: string;
  /** Optional small leading icon */
  icon?: ReactNode;
  /** Accessible description of the coded UI mockup for screen readers */
  mockupLabel: string;
  /** Coded theme-aware HTML/SVG UI mockup shown in the pastel canvas */
  mockup: ReactNode;
}

export interface FeatureShowcaseProps {
  /** Uppercase monospace brand-blue section eyebrow */
  eyebrow: string;
  /** Section heading rendered as an h2 */
  heading: string;
  /** Optional heading id for section aria-labelledby linkage */
  headingId?: string;
  /** Concise subtitle beneath the heading */
  subtitle: string;
  /** Desktop 50/50 split direction (mobile always places text/tabs above canvas) */
  direction?: ShowcaseDirection;
  /** Pastel canvas background token (paired Light + Dark surface) */
  canvasTone?: ShowcaseCanvasTone;
  /** Ordered accordion tabs and their matching coded mockups */
  tabs: readonly FeatureShowcaseTab[];
  /** Optional accessible label for the disclosure group */
  tablistLabel?: string;
  /** Optional extra classes for the outer wrapper */
  className?: string;
}

const CANVAS_TONE_CLASSES: Record<ShowcaseCanvasTone, string> = {
  sky: "bg-[var(--canvas-sky)]",
  lavender: "bg-[var(--canvas-lavender)]",
  mint: "bg-[var(--canvas-mint)]",
  peach: "bg-[var(--canvas-peach)]",
  butter: "bg-[var(--canvas-butter)]",
};

/**
 * Reusable 50/50 split showcase with clickable accordion disclosures and a theme-aware
 * pastel canvas stage. Supports `media-right` and `media-left` desktop layouts,
 * keyboard navigation (Tab/Enter/Space + ArrowUp/ArrowDown/Home/End), accessible
 * disclosure/region ARIA semantics, and `prefers-reduced-motion`.
 */
export function FeatureShowcase({
  eyebrow,
  heading,
  headingId,
  subtitle,
  direction = "media-right",
  canvasTone = "sky",
  tabs,
  tablistLabel,
  className,
}: FeatureShowcaseProps) {
  const baseId = useId();
  const [activeTabId, setActiveTabId] = useState<string>(tabs[0]?.id ?? "");
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTabId),
  );

  function activateByIndex(index: number) {
    const target = tabs[index];
    if (!target) return;
    setActiveTabId(target.id);
    tabButtonRefs.current[index]?.focus();
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const count = tabs.length;
    if (count === 0) return;

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        activateByIndex((index + 1) % count);
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        activateByIndex((index - 1 + count) % count);
        break;
      }
      case "Home": {
        event.preventDefault();
        activateByIndex(0);
        break;
      }
      case "End": {
        event.preventDefault();
        activateByIndex(count - 1);
        break;
      }
      default:
        break;
    }
  }

  const isMediaLeft = direction === "media-left";

  return (
    <div className={clsx("landing-motion", className)}>
      {/* Centered Swiss editorial header band (matches time.fyi rhythm) */}
      <div className="px-5 py-16 text-center sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[680px]">
          <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--landing-accent)] uppercase">
            {eyebrow}
          </p>

          <h2
            id={headingId}
            className="mt-3 font-heading text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-foreground sm:text-4xl lg:text-[2.625rem]"
          >
            {heading}
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Flush hairline-divided 50/50 split band (zero outer rounded borders) */}
      <div
        className={clsx(
          "grid grid-cols-1 gap-px border-t border-[var(--landing-rail)] bg-[var(--landing-rail)]",
          isMediaLeft ? "lg:grid-cols-[7fr_5fr]" : "lg:grid-cols-[5fr_7fr]",
        )}
      >
        {/* Vertical Accordion Disclosure Group */}
        <div
          role="group"
          aria-label={tablistLabel ?? heading}
          className={clsx(
            "flex min-w-0 flex-col bg-background",
            isMediaLeft ? "lg:order-2" : "lg:order-1",
          )}
        >
          {tabs.map((tab, index) => {
            const isActive = index === activeIndex;
            const tabId = `${baseId}-tab-${tab.id}`;
            const panelId = `${baseId}-panel-${tab.id}`;
            const descId = `${baseId}-desc-${tab.id}`;

            return (
              <div
                key={tab.id}
                className={clsx(
                  "relative border-b border-[var(--landing-rail)] transition-colors duration-200 last:border-b-0",
                  isActive
                    ? "bg-[var(--landing-accent-soft)]/45 dark:bg-[var(--landing-accent-soft)]/35"
                    : "hover:bg-muted/35",
                )}
              >
                {/* Brand-blue active vertical indicator bar along left tab divider */}
                <span
                  aria-hidden="true"
                  className={clsx(
                    "pointer-events-none absolute top-0 bottom-0 left-0 w-[2.5px] origin-top transition-[transform,opacity,background-color] duration-200 ease-out",
                    isActive
                      ? "scale-y-100 bg-[var(--landing-accent)] opacity-100"
                      : "scale-y-0 bg-transparent opacity-0",
                  )}
                />

                <button
                  ref={(el) => {
                    tabButtonRefs.current[index] = el;
                  }}
                  id={tabId}
                  type="button"
                  aria-expanded={isActive}
                  aria-controls={panelId}
                  aria-describedby={isActive ? descId : undefined}
                  onClick={() => setActiveTabId(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={clsx(
                    "group flex w-full cursor-pointer items-center justify-between gap-3 px-6 py-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--landing-accent)] lg:px-8 lg:py-5.5",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {tab.icon && (
                      <span
                        aria-hidden="true"
                        className={clsx(
                          "flex size-4 shrink-0 items-center justify-center transition-colors duration-200",
                          isActive
                            ? "text-[var(--landing-accent)]"
                            : "text-muted-foreground/70 group-hover:text-foreground/80",
                        )}
                      >
                        {tab.icon}
                      </span>
                    )}
                    <span className="font-heading text-[15px] leading-snug font-semibold tracking-tight sm:text-base">
                      {tab.title}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5">
                    {tab.keycaps && tab.keycaps.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        {tab.keycaps.map((keyLabel) => (
                          <Keycap
                            key={keyLabel}
                            size="sm"
                            className={clsx(
                              "transition-colors duration-200",
                              isActive
                                ? "border-[var(--landing-accent)]/45 text-foreground"
                                : "opacity-80 group-hover:opacity-100",
                            )}
                          >
                            {keyLabel}
                          </Keycap>
                        ))}
                      </span>
                    )}

                    {tab.badge && (
                      <span className="rounded-full border border-[var(--landing-rail-strong)] bg-background/80 px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                        {tab.badge}
                      </span>
                    )}

                    <span
                      aria-hidden="true"
                      className={clsx(
                        "ml-1 flex size-5 items-center justify-center rounded-full text-xs transition-transform duration-200",
                        isActive
                          ? "rotate-45 text-[var(--landing-accent)]"
                          : "text-muted-foreground/60 group-hover:text-foreground/80",
                      )}
                    >
                      <svg viewBox="0 0 12 12" fill="none" className="size-3">
                        <path
                          d="M6 2.5v7M2.5 6h7"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </span>
                </button>

                {/* Smoothly expanding tab description */}
                <div
                  id={descId}
                  aria-hidden={!isActive}
                  className={clsx(
                    "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                    isActive
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="overflow-hidden">
                    <p
                      className={clsx(
                        "pr-6 pb-5 text-[13.5px] leading-relaxed text-pretty text-muted-foreground sm:text-sm lg:pr-8 lg:pb-5.5",
                        tab.icon
                          ? "pl-[3.125rem] lg:pl-[3.625rem]"
                          : "pl-6 lg:pl-8",
                      )}
                    >
                      {tab.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Flush Edge-to-Edge Pastel Canvas Stage (matches time.fyi) */}
        <div
          className={clsx(
            "relative flex min-w-0 items-center justify-center overflow-hidden p-5 sm:p-8 lg:min-h-[468px] lg:p-9",
            CANVAS_TONE_CLASSES[canvasTone],
            isMediaLeft ? "lg:order-1" : "lg:order-2",
          )}
        >
          {/* Subtle Swiss drafting dot grid on pastel canvas */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--landing-rail)_1px,transparent_0)] [background-size:18px_18px] opacity-65 dark:opacity-55"
          />

          {/* Stacked preview regions keep height steady while cross-fading smoothly */}
          <div className="relative z-10 grid w-full items-center">
            {tabs.map((tab, index) => {
              const isActive = index === activeIndex;
              const tabId = `${baseId}-tab-${tab.id}`;
              const panelId = `${baseId}-panel-${tab.id}`;

              return (
                <div
                  key={tab.id}
                  id={panelId}
                  role="region"
                  aria-labelledby={tabId}
                  aria-hidden={!isActive}
                  inert={!isActive}
                  className={clsx(
                    "col-start-1 row-start-1 w-full min-w-0 transition-[opacity,transform] duration-250 ease-out",
                    isActive
                      ? "visible translate-y-0 opacity-100"
                      : "pointer-events-none invisible translate-y-1.5 opacity-0",
                  )}
                >
                  <p className="sr-only">{tab.mockupLabel}</p>
                  {tab.mockup}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
