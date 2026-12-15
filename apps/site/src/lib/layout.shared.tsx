import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { BrandMark } from "@/components/brand-mark";
import { siteConfig } from "@/lib/site";
import { AppWindow, SquareBookmark } from "lucide-react";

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
      {
        text: "Introduction",
        url: "/docs",
        icon: <SquareBookmark />,
      },
      {
        text: siteConfig.appLabel,
        url: siteConfig.appUrl,
        external: true,
        icon: <AppWindow />,
      },
    ],
    githubUrl: siteConfig.githubUrl,
  };
}
