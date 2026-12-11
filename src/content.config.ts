import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      order: z.number().int(),
      poster: z.enum(["ledger", "court", "blocks"]),
      color: z.enum(["blue", "court", "mustard", "clay"]),
      caption: z.string(),
      hero: image().optional(),
      stack: z.array(z.string()).min(1),
      repo: z.url(),
      live: z.url().optional(),
      year: z.number().int(),
      role: z.string().optional(),
    }),
});

const blog = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).optional(),
  }),
});

export const collections = { projects, blog };
