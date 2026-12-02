import type { APIRoute } from "astro";
import { siteConfig } from "@/lib/site";
import { source } from "@/lib/source";

export const prerender = true;

function toCanonicalDocUrl(path: string): string {
  const normalized = path.endsWith("/") ? path : `${path}/`;
  return new URL(normalized, siteConfig.siteUrl).toString();
}

export const GET: APIRoute = () => {
  const pages = [...source.getPages()].sort((a, b) =>
    a.url.localeCompare(b.url),
  );

  const docLines = pages.map((page) => {
    const url = toCanonicalDocUrl(page.url);
    const description = page.data.description
      ? `: ${page.data.description}`
      : "";
    return `- [${page.data.title}](${url})${description}`;
  });

  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    `- Website: ${new URL("/", siteConfig.siteUrl).toString()}`,
    `- Web App: ${new URL("/", siteConfig.appUrl).toString()}`,
    `- Source Code (MIT): ${siteConfig.githubUrl}`,
    "",
    "## Key Facts",
    "",
    "- 100% local-first: all data lives in the browser's IndexedDB via Dexie. No servers, accounts, or telemetry.",
    "- Work surfaces: Kanban board, list view, calendar, timeline, Excalidraw whiteboard, rich TipTap pages, and sticky notes.",
    "- Offline-ready installable PWA with optional AES-256-GCM passphrase-encrypted whole-workspace JSON backups.",
    "",
    "## Documentation",
    "",
    ...docLines,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
