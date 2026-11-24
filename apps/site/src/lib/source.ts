import { getCollection } from "astro:content";
import { toFumadocsSource } from "@fumadocs/astro/source";
import { loader } from "fumadocs-core/source";

export const source = loader({
  baseUrl: "/docs",
  source: toFumadocsSource(
    await getCollection("docs"),
    await getCollection("meta"),
  ),
});

export const blogSource = loader({
  baseUrl: "/blog",
  source: toFumadocsSource(await getCollection("blog")),
});

export function getPublishedBlogPosts() {
  return blogSource
    .getPages()
    .filter((post) => !post.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function formatBlogDate(date: Date, month: "short" | "long" = "short") {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month,
    day: "numeric",
  }).format(date);
}
