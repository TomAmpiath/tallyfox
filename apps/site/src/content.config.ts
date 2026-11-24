import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { metaLoader, pageLoader } from "@fumadocs/astro/loaders";
import { pageSchema } from "fumadocs-core/source/schema";

export const collections = {
  docs: defineCollection({ loader: pageLoader("docs") }),
  meta: defineCollection({ loader: metaLoader("docs") }),
  blog: defineCollection({
    loader: pageLoader("blog"),
    schema: pageSchema.extend({
      date: z.coerce.date(),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
  }),
};
