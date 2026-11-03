import { navigate } from "astro:transitions/client";

type Visits = { list?: string; at: Record<string, number> };
const DETAIL = /^\/[a-z]{2}\/(projects|experience)\/[^/]+\/$/;

const read = (): Visits => {
  try {
    return JSON.parse(sessionStorage.getItem("visits") ?? "") as Visits;
  } catch {
    return { at: {} };
  }
};

export function backTarget() {
  const path = location.pathname;
  const home = path.slice(0, 4); // "/fr/"
  if (!DETAIL.test(path)) return home;
  const list = read().list;
  return list?.startsWith(home) ? list : home;
}

export function goBack(link: HTMLAnchorElement) {
  const at = read().at[backTarget()];
  const here = history.state?.index ?? 0;
  if (at !== undefined && at < here) history.go(at - here);
  else navigate(link.href);
}

document.addEventListener("astro:page-load", () => {
  const path = location.pathname;
  const here = history.state?.index ?? 0;
  const visits = read();
  for (const [p, i] of Object.entries(visits.at))
    if (i >= here) delete visits.at[p];
  visits.at[path] = here;
  if (!DETAIL.test(path)) visits.list = path;
  try {
    sessionStorage.setItem("visits", JSON.stringify(visits));
  } catch {}
});
