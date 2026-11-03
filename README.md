# portfolio-2027

Source of [clementomnes.dev](https://clementomnes.dev), my personal portfolio. It is a static Astro site in English and French, with a page for each project and experience.

![CI](https://github.com/clementmns/portfolio-2027/actions/workflows/ci.yml/badge.svg)

## Stack

- [Astro](https://astro.build) 7 with MDX and the sitemap integration
- Tailwind CSS 4 through its Vite plugin
- [Motion](https://motion.dev) for the animations and Hugeicons for the icons
- TypeScript in strict mode, checked with `astro check`

## Getting started

You need Node 22.23.4 or later (CI runs on Node 24) and pnpm 11.

```sh
pnpm install
pnpm dev
```

The dev server runs on http://localhost:4321.

| Command          | What it does                                   |
| :--------------- | :--------------------------------------------- |
| `pnpm dev`       | Starts the dev server                          |
| `pnpm build`     | Builds the static site into `dist/`            |
| `pnpm preview`   | Serves the built site locally                  |
| `pnpm typecheck` | Runs `astro check` on the Astro and TS files   |

## Project layout

```text
src/
├── content/        projects and experiences in MDX, one folder per language (en, fr)
├── i18n/messages/  UI strings for each page, in both languages
├── data/           contact links, timeline and diagram data
├── components/     layouts, UI pieces and the hand-drawn "pencil" components
├── lib/            helpers to load collections, icons, the GitHub graph, etc.
├── pages/          routes, localized pages live under [lang]/
└── assets/         images processed by Astro
public/             favicons, Open Graph images and robots.txt
```

To add a project, create the same MDX file in `src/content/projects/en/` and `src/content/projects/fr/`. The frontmatter is validated by the schema in `src/content.config.ts`, so a missing field fails the build.

## Things fetched at build time

The build needs network access because a few things are downloaded when it runs.

- The resume PDF is copied from the [clementmns/resume](https://github.com/clementmns/resume) repository and served at `/clement-omnes-resume.pdf`. If the download fails, the build fails too, which avoids shipping a broken CV link.
- The GitHub contribution graph is scraped from my public profile. When it can't be reached the build still passes and the graph is simply left out.
- Fonts (Google Sans, Literata and Geist Mono) come from Google Fonts through Astro's font API.

## CI

Every push to `main` and every pull request runs the workflow in `.github/workflows/ci.yml`. It installs the dependencies from the lockfile, runs the type check and builds the site.
