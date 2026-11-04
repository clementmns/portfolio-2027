import type { MarkdownHeading } from "astro"

export type TocItem = { id: string; title: string }

export const sectionsOf = (headings: MarkdownHeading[]): TocItem[] =>
  headings
    .filter(({ depth }) => depth === 2)
    .map(({ slug, text }) => ({ id: slug, title: text }))
