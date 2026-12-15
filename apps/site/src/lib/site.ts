const githubUrl = "https://github.com/TomAmpiath/tallyfox";

export const siteConfig = {
  name: "Tallyfox",
  wordmark: "Tallyfox",
  tagline: "A minimalist, local-first space for your tasks.",
  title: "Tallyfox — Local-First Kanban Board, Whiteboard & Notes",
  description:
    "Free, open-source local-first workspace: Kanban board, list, calendar, timeline, Excalidraw whiteboard, pages, and stickies stored in your browser.",
  ogImageAlt:
    "Tallyfox — local-first Kanban board, timeline, whiteboard, pages, and sticky notes stored in your browser",
  siteUrl: import.meta.env.PUBLIC_SITE_URL || "http://localhost:4321",
  appUrl: import.meta.env.PUBLIC_APP_URL || `${githubUrl}/releases`,
  appLabel: import.meta.env.PUBLIC_APP_URL ? "Open App" : "Download",
  githubUrl,
  githubIssuesUrl: `${githubUrl}/issues`,
  githubLicenseUrl: `${githubUrl}/blob/main/LICENSE`,
  navLinks: [
    { href: "/#features", label: "Features" },
    { href: "/#local-first", label: "Local-First" },
    { href: "/#faq", label: "FAQ" },
    { href: "/docs/", label: "Docs" },
  ],
} as const;
