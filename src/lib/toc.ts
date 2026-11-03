import type { MarkdownHeading } from "astro"

export type TocItem = { id: string; title: string }

// "##" titles of a write-up, in reading order
export const sectionsOf = (headings: MarkdownHeading[]): TocItem[] =>
  headings
    .filter(({ depth }) => depth === 2)
    .map(({ slug, text }) => ({ id: slug, title: text }))
