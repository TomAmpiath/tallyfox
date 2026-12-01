import type { APIRoute } from "astro";
import { createFromSource } from "fumadocs-core/search/server";
import { source } from "@/lib/source";

export const prerender = true;

const server = createFromSource(source, {
  async buildIndex(page) {
    const structuredData = await page.data.structuredData();
    return {
      id: page.url,
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      structuredData,
    };
  },
});

export const GET: APIRoute = () => server.staticGET();
