import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import fumadocs, { serializeSitemap } from "@fumadocs/astro";

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || "https://nanoboard.fyi",
  output: "static",
  integrations: [
    react(),
    fumadocs({
      collections: {
        docs: {
          dir: "content/docs",
          components: "./src/components/docs/mdx.tsx",
        },
        blog: { dir: "content/blog" },
      },
    }),
    sitemap({
      serialize: serializeSitemap,
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
