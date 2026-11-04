import { getCollection, type CollectionEntry } from "astro:content"
import type { Locale } from "@/i18n"

export const experienceSlug = (experience: CollectionEntry<"experiences">) =>
  experience.id.split("/")[1]

export async function getExperiences(lang: Locale) {
  const experiences = await getCollection("experiences", ({ id }) =>
    id.startsWith(`${lang}/`)
  )
  return experiences.sort((a, b) => a.data.order - b.data.order)
}
