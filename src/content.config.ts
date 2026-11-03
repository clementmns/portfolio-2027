import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection, reference } from "astro:content";

const linkSchema = z.object({ label: z.string(), href: z.url() });

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order: z.number(),
      featured: z.boolean().default(false),
      language: z.string(),
      link: linkSchema.optional(),
      lede: z.string(),
      meta: z.string().optional(),
      shot: z
        .object({
          image: image().optional(),
          alt: z.string(),
          caption: z.string(),
        })
        .optional(),
      overview: z.array(z.object({ key: z.string(), value: z.string() })),
      links: z.array(linkSchema).default([]),
      diagram: z.object({ label: z.string(), caption: z.string() }).optional(),
    }),
});

const experiences = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/experiences" }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    meta: z.string(), // role or degree, and dates
    lede: z.string(),
    overview: z.array(z.object({ key: z.string(), value: z.string() })),
    links: z.array(linkSchema).default([]),
    projects: z.array(reference("projects")).default([]),
  }),
});

export const collections = { projects, experiences };
