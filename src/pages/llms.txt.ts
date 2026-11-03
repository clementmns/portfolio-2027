// /llms.txt: a Markdown map of the site for AI agents (format: llmstxt.org).
// Built from the content collections, so a new project or experience shows up
// here on its own. English only: the French pages mirror it under /fr/.
import type { APIRoute } from "astro"
import { contact } from "@/data/contact"
import { useTranslations } from "@/i18n"
import home from "@/i18n/messages/home.json"
import { experienceSlug, getExperiences } from "@/lib/experiences"
import { getProjects, projectSlug } from "@/lib/projects"

export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site).href
  const t = useTranslations("en", home)
  const projects = await getProjects("en")
  const experiences = await getExperiences("en")

  // Same intro as the home page, with the link placeholders as plain names
  const lead = t("intro.lead", { cesi: "CESI", r3mscore: "R3mScore" }).join("")
  const search = t("intro.search", { dates: t("intro.dates") }).join("")

  const body = [
    "# Clément Omnès",
    "",
    `> ${lead}`,
    "",
    `${search} Every page also exists in French, under /fr/ instead of /en/.`,
    "",
    "## Pages",
    "",
    `- [Home](${url("/en/")}): introduction, experience and featured projects`,
    `- [About me](${url("/en/about/")}): background, studies and life outside work`,
    `- [Projects](${url("/en/projects/")}): every project, with its language and link`,
    "",
    "## Projects",
    "",
    ...projects.map(
      (p) =>
        `- [${p.data.title}](${url(`/en/projects/${projectSlug(p)}/`)}): ${p.data.language}. ${p.data.lede}`
    ),
    "",
    "## Experience",
    "",
    ...experiences.map(
      (e) =>
        `- [${e.data.title}](${url(`/en/experience/${experienceSlug(e)}/`)}): ${e.data.meta}. ${e.data.lede}`
    ),
    "",
    "## Contact",
    "",
    `- [Resume](${url("/clement-omnes-resume.pdf")}): CV as a PDF`,
    `- [GitHub](${contact.github})`,
    `- [LinkedIn](${contact.linkedin})`,
    `- Email: ${contact.email.replace("mailto:", "")}`,
    "",
  ].join("\n")

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
