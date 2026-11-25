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
      "Everything lives locally in your browser's IndexedDB database, managed through Dexie. There is no Nanoboard backend, database server, or user account — your projects, columns, tasks, labels, pages, local image assets, whiteboard scenes, and stickies stay on your device.",
  },
  {
    id: "clearing-browser-data",
    question: "What happens if I clear my browser data or switch devices?",
    answer:
      "Because IndexedDB is tied to your browser profile, clearing site storage for Nanoboard deletes your local database, and separate browsers or devices each keep their own independent store. Download a manual whole-workspace JSON backup before clearing storage or moving machines so you can restore everything cleanly.",
  },
  {
    id: "backup-vs-task-transfer",
    question: "How is a whole-workspace backup different from task transfer?",
    answer:
      "A whole-workspace backup saves your entire local database as a versioned nanoboard-backup JSON file — projects, columns, tasks, labels, pages, whiteboards, and stickies. Restoring it shows a preview and replaces your current local data. Task transfer works per project instead: it exports and imports tasks in a Kaneo-compatible JSON interchange format, appending tasks and preserving descriptions and archive status for moving between projects or compatible tools.",
  },
  {
    id: "offline-pwa",
    question: "Does Nanoboard work offline?",
    answer:
      "Yes. Nanoboard is an installable Progressive Web App (PWA). The app shell and core task surfaces are precached at install time so they work offline immediately, while the larger Excalidraw whiteboard and rich Pages modules cache locally on your first online visit and work offline thereafter. Every read and write goes straight to IndexedDB.",
  },
  {
    id: "no-cloud-sync",
    question: "Why is there no cloud sync or multi-device sync?",
    answer:
      "Cloud sync is intentionally out of scope. Avoiding remote servers, user accounts, and sync infrastructure keeps Nanoboard fast, predictable, zero-cost, and private by design. When you want to carry your work to another browser or computer, export a manual JSON backup and restore it there.",
  },
  {
    id: "privacy-telemetry",
    question: "Does Nanoboard collect analytics, telemetry, or personal data?",
    answer:
      "No. There are no accounts, no tracking scripts, no telemetry beacons, and no remote APIs receiving your tasks or notes. Both the web app and this public site run statically without analytics.",
  },
  {
    id: "demo-workspace",
    question: "What is the demo workspace I see on first launch?",
    answer:
      "Fresh browser databases start seeded with a small demo workspace — sample projects, columns, tasks, labels, and pages — so you can try every work surface right away. Those seeded items are ordinary local rows that you can edit, archive, or delete freely.",
  },
  {
    id: "mit-self-hosting",
    question: "Is Nanoboard really free, and can I self-host it?",
    answer:
      "Yes. Nanoboard is open source under the MIT License with no paid tiers, trials, or locked features. Because it compiles to static frontend assets with no server runtime, you can fork the repository on GitHub and host your own copy on Cloudflare Pages, Netlify, GitHub Pages, or any static file server.",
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
    <div className="divide-y divide-[var(--landing-rail)] border-y border-[var(--landing-rail)]">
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
                className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-lg py-5 text-left text-[15px] font-medium text-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-accent)] focus-visible:ring-inset sm:text-base"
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
                <p className="pr-10 pb-5 text-sm leading-relaxed text-pretty text-muted-foreground sm:text-[15px]">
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
