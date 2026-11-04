import { getCollection, type CollectionEntry } from "astro:content"
import type { Locale } from "@/i18n"

export const projectSlug = (project: CollectionEntry<"projects">) =>
  project.id.split("/")[1]

export async function getProjects(lang: Locale) {
  const projects = await getCollection("projects", ({ id }) =>
    id.startsWith(`${lang}/`)
  )
  return projects.sort((a, b) => a.data.order - b.data.order)
}
