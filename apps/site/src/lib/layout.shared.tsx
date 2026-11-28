import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { siteConfig } from "@/lib/site";

function DocsLogo() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6 shrink-0"
      >
        <rect
          x="0.5"
          y="0.5"
          width="23"
          height="23"
          rx="4.5"
          className="fill-card"
        />
        <rect x="4" y="4" width="4" height="16" rx="1.5" fill="#3E77FD" />
        <rect x="10" y="4" width="4" height="11" rx="1.5" fill="#3E77FD" />
        <rect x="16" y="4" width="4" height="5" rx="1.5" fill="#3E77FD" />
        <rect
          x="16"
          y="11"
          width="4"
          height="4"
          rx="1.5"
          opacity="0.45"
          fill="#3E77FD"
        />
      </svg>
      <span className="font-heading text-base font-semibold tracking-tight text-foreground">
        {siteConfig.name}
      </span>
    </span>
  );
}

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <DocsLogo />,
      url: "/",
    },
    links: [
      { text: "Docs", url: "/docs" },
      { text: "Open App", url: siteConfig.appUrl, external: true },
    ],
    githubUrl: siteConfig.githubUrl,
  };
}
