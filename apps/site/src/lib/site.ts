const githubUrl = "https://github.com/ifelx74/nanoboard";

export const siteConfig = {
  name: "Nanoboard",
  wordmark: "nanoboard.fyi",
  tagline: "A minimalist, local-first space for your tasks.",
  title: "Nanoboard — Minimalist, Local-First Space for Your Tasks",
  description:
    "Minimalist, open-source space for your tasks: Kanban board, whiteboard, calendar, timeline, pages, and sticky notes — fast, private, and stored in your browser.",
  siteUrl: import.meta.env.PUBLIC_SITE_URL || "https://nanoboard.fyi",
  appUrl: import.meta.env.PUBLIC_APP_URL || "https://nanoboard.pages.dev",
  githubUrl,
  githubIssuesUrl: `${githubUrl}/issues`,
  githubLicenseUrl: `${githubUrl}/blob/main/LICENSE`,
  navLinks: [
    { href: "/#features", label: "Features" },
    { href: "/#local-first", label: "Local-First" },
    { href: "/#open-source", label: "Open Source" },
    { href: "/#faq", label: "FAQ" },
    { href: "/docs", label: "Docs" },
  ],
} as const;
