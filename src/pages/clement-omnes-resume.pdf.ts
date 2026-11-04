// NOTE: copied from the resume repo at build time: a new CV shows up on the next deploy.
import type { APIRoute } from "astro"

const SOURCE = "https://github.com/clementmns/resume/raw/main/clement-omnes-resume.pdf"

export const GET: APIRoute = async () => {
  const response = await fetch(SOURCE)
  // NOTE: fail the build rather than ship a CV link that leads nowhere.
  if (!response.ok) throw new Error(`Resume download failed (${response.status}): ${SOURCE}`)

  return new Response(await response.arrayBuffer(), {
    headers: { "Content-Type": "application/pdf" },
  })
}
