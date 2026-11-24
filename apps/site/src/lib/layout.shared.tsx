import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { siteConfig } from "@/lib/site";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: siteConfig.name,
      url: "/",
    },
    links: [
      { text: "Docs", url: "/docs" },
      { text: "Blog", url: "/blog" },
      { text: "Open App", url: siteConfig.appUrl, external: true },
    ],
    githubUrl: siteConfig.githubUrl,
  };
}
