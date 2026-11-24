import { defineCollection } from "astro:content";
import { metaLoader, pageLoader } from "@fumadocs/astro/loaders";

export const collections = {
  docs: defineCollection({ loader: pageLoader("docs") }),
  meta: defineCollection({ loader: metaLoader("docs") }),
};
