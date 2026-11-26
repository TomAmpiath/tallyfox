import { clsx } from "clsx";
import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "indexeddb-storage",
    question: "Where is my data stored?",
    answer:
      "Everything lives in your browser's IndexedDB database through Dexie. There is no server or user account, so your projects, columns, tasks, labels, pages, images, whiteboards, and stickies stay on your device.",
  },
  {
    id: "clearing-browser-data",
    question: "What happens if I clear my browser data or switch devices?",
    answer:
      "IndexedDB belongs to your browser profile. Clearing site storage deletes your local database, and each browser or device keeps its own store. Download a whole-workspace JSON backup before clearing storage or moving machines so you can restore everything.",
  },
  {
    id: "backup-vs-task-transfer",
    question: "How is a whole-workspace backup different from task transfer?",
    answer:
      "A whole-workspace backup exports your entire local database as a versioned nanoboard-backup JSON file, including projects, columns, tasks, labels, pages, whiteboards, and stickies. Restoring it shows item counts first and replaces your local data. Task transfer works on one project at a time as JSON. It appends tasks and keeps descriptions and archive status.",
  },
  {
    id: "offline-pwa",
    question: "Does Nanoboard work offline?",
    answer:
      "Yes. Nanoboard is an installable Progressive Web App. The app shell and core task views cache at install time so they work offline right away. The Excalidraw whiteboard and rich pages modules cache after your first online visit and work offline from then on.",
  },
  {
    id: "no-cloud-sync",
    question: "Why is there no cloud sync?",
    answer:
      "For now, we focus on local-first, offline-first, and privacy-first design. Cloud sync is a complex feature that requires a server runtime, user accounts, and data storage. We may add it in the future if we can do it without compromising our core principles.",
  },
  {
    id: "privacy-telemetry",
    question: "Does Nanoboard collect analytics or personal data?",
    answer:
      "No. There are no accounts, tracking scripts, telemetry, or remote APIs. Both the web app and this site run statically without analytics.",
  },
  {
    id: "demo-workspace",
    question: "What is the demo workspace I see on first launch?",
    answer:
      "New browser databases start with sample projects, columns, tasks, labels, and pages so you can try every view right away. They are normal local items that you can edit, archive, or delete.",
  },
  {
    id: "mit-self-hosting",
    question: "Is Nanoboard really free, and can I self-host it?",
    answer:
      "Yes. Nanoboard is MIT licensed with no paid tiers or locked features. It builds to static files with no server runtime, so you can fork it on GitHub and host it on Cloudflare Pages, Netlify, GitHub Pages, or any static host.",
  },
];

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
