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
