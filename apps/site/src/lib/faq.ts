export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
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
