import type { ImageMetadata } from "astro";
import type { Locale } from "@/i18n";
import cesiLogo from "@/assets/previews/cesi-logo.png";
import r3mscoreLogo from "@/assets/previews/r3mscore-mark.png";
import iutLogo from "@/assets/previews/univ-rouen-logo.png";

type Entry = {
  title: string;
  slug: string; // page under /experience/
  site: string; // the company / school site, opened by the name
  logo: ImageMetadata; // square
  category: string; // grey, after the name
  dates: string;
  description: string; // role first, then one sentence
};

const r3mscore = {
  title: "R3mScore",
  slug: "r3mscore",
  site: "https://r3mscore.com",
  logo: r3mscoreLogo,
};
const cesi = {
  title: "CESI",
  slug: "cesi",
  site: "https://www.cesi.fr",
  logo: cesiLogo,
};
// Université de Rouen Normandie mark, cropped from its color logo
const iut = { slug: "iut", site: "https://www.univ-rouen.fr", logo: iutLogo };

// Home: "experience"
export const experience: Record<Locale, Entry[]> = {
  en: [
    {
      ...r3mscore,
      category: "Survey platform",
      dates: "2024 — now",
      description:
        "Apprentice software engineer. I build with Java and React and design the platform’s generative AI features.",
    },
    {
      ...cesi,
      category: "Computer science",
      dates: "2025 — 2028",
      description:
        "Computer science engineering, work-study track. System design, big data, networking and load balancing.",
    },
    {
      ...iut,
      title: "University of Rouen",
      category: "Multimedia and internet",
      dates: "2022 — 2025",
      description:
        "Bachelor’s degree in multimedia. Where I learned to think about the product and its users first.",
    },
  ],
  fr: [
    {
      ...r3mscore,
      category: "Plateforme de questionnaires",
      dates: "2024 — auj.",
      description:
        "Ingénieur logiciel en alternance. Je développe en Java et React et conçois les fonctionnalités d’IA générative de la plateforme.",
    },
    {
      ...cesi,
      category: "Informatique",
      dates: "2025 — 2028",
      description:
        "Cycle ingénieur informatique en alternance. System design, big data, réseau et répartition de charge.",
    },
    {
      ...iut,
      title: "IUT de Rouen",
      category: "BUT MMI",
      dates: "2022 — 2025",
      description:
        "Métiers du multimédia et de l’internet. Là où j’ai appris à penser produit et utilisateurs avant le code.",
    },
  ],
};
