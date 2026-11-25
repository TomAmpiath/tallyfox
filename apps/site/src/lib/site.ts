const githubUrl = "https://github.com/ifelx74/tallyfox";

export const siteConfig = {
  name: "Tallyfox",
  wordmark: "tallyfox.fyi",
  tagline: "A minimalist, local-first space for your tasks.",
  title: "Tallyfox — Minimalist, Local-First Space for Your Tasks",
  description:
    "Minimalist, open-source space for your tasks: Kanban board, whiteboard, calendar, timeline, pages, and sticky notes — fast, private, and stored in your browser.",
  siteUrl: import.meta.env.PUBLIC_SITE_URL || "https://tallyfox.fyi",
  appUrl: import.meta.env.PUBLIC_APP_URL || "https://tallyfox.pages.dev",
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
