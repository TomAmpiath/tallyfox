import { clsx } from "clsx";
import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { FAQ_ITEMS } from "@/lib/faq";

export function FaqAccordion() {
  const baseId = useId();
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleToggle(id: string) {
    setOpenId((current) => (current === id ? null : id));
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;

    if (event.key === "ArrowDown") {
      nextIndex = (index + 1) % FAQ_ITEMS.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = (index - 1 + FAQ_ITEMS.length) % FAQ_ITEMS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = FAQ_ITEMS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      triggerRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div className="divide-y divide-[var(--landing-rail)]">
      {FAQ_ITEMS.map((item, index) => {
        const isOpen = openId === item.id;
        const buttonId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id} className="group">
            <h3 className="m-0 font-sans text-base font-medium tracking-normal">
              <button
                ref={(el) => {
                  triggerRefs.current[index] = el;
                }}
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => handleToggle(item.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-6 text-left text-[15px] font-medium text-foreground transition-colors hover:bg-muted/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-accent)] focus-visible:ring-inset sm:px-8 sm:text-base lg:px-9"
              >
                <span className="pr-2 text-pretty">{item.question}</span>
                <span
                  aria-hidden="true"
                  className={clsx(
                    "landing-motion inline-flex size-7 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                    isOpen
                      ? "border-[var(--landing-accent)] bg-[var(--landing-accent-soft)] text-[var(--landing-accent)]"
                      : "border-[var(--landing-rail-strong)] bg-background text-muted-foreground group-hover:border-foreground/30 group-hover:text-foreground",
                  )}
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    className={clsx(
                      "landing-motion size-3.5 transition-transform duration-200",
                      isOpen && "rotate-45",
                    )}
                  >
                    <path
                      d="M8 3.25v9.5M3.25 8h9.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={!isOpen}
              inert={!isOpen}
              className={clsx(
                "landing-motion grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-6 pr-12 pb-6 text-sm leading-relaxed text-pretty text-muted-foreground sm:px-8 sm:pr-14 sm:text-[15px] lg:px-9">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
