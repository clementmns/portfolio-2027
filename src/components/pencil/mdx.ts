// Components available in MDX write-ups (projects and experiences), so both
// pages offer the same toolbox. "##" titles get the pencil rule.
import Circle from "./circle.astro"
import Diagram from "./diagram.astro"
import Heading from "./heading.astro"
import Mark from "./mark.astro"
import Note from "./note.astro"
import Shot from "./shot.astro"

export const mdxComponents = { h2: Heading, Circle, Diagram, Mark, Note, Shot }
