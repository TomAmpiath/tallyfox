import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { BrandMark } from "@/components/brand-mark";
import { siteConfig } from "@/lib/site";

function DocsLogo() {
  return (
    <span className="inline-flex items-center gap-2">
      <BrandMark />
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
