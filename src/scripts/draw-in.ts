import { inView } from "motion";

let stop: VoidFunction | undefined;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const UNIT = "a, mark, svg, img, .circled, [data-preview], .whitespace-nowrap";
const SHORT = 60;
const STEP = 15;
const SPREAD = 300;

function collect(node: Node, parts: (Text | Element)[] = []) {
  for (const child of node.childNodes) {
    if (child instanceof Text) parts.push(child);
    else if (child instanceof Element) {
      if (child.matches(UNIT)) parts.push(child);
      else collect(child, parts);
    }
  }
  return parts;
}

function split(block: HTMLElement) {
  let i = 0;
  const parts = collect(block);
  const letters = (block.textContent ?? "").trim().length < SHORT;
  const piece = (text: string, glued: boolean) => {
    const span = document.createElement("span");
    span.className = glued ? "c glued" : "c";
    span.style.setProperty("--i", String(i++));
    span.textContent = text;
    return span;
  };
  const words: HTMLElement[] = [];
  for (const part of parts) {
    if (part instanceof Element) {
      part.classList.add("u");
      (part as HTMLElement).style.setProperty("--i", String(i++));
      continue;
    }
    const tokens = part.data.split(/(\s+)/).filter(Boolean);
    const pieces = tokens.map((token, t) => {
      if (!token.trim()) return token;
      const glued =
        (t === 0 && part.previousSibling instanceof Element) ||
        (t === tokens.length - 1 && part.nextSibling instanceof Element);
      const word = letters
        ? document.createElement("span")
        : piece(token, glued);
      if (letters) {
        word.className = "w";
        for (const char of token) word.append(piece(char, glued));
      }
      words.push(word);
      return word;
    });
    part.replaceWith(...pieces);
  }
  block.style.setProperty("--s", String(Math.min(STEP, SPREAD / i)));

  return () => {
    for (const word of words) word.replaceWith(word.textContent ?? "");
    block.normalize();
    for (const part of parts)
      if (part instanceof Element) part.classList.remove("u");
  };
}

const arrived = (block: Element) =>
  Promise.all(
    block
      .getAnimations({ subtree: true })
      .filter((a) => a instanceof CSSAnimation && a.animationName === "char")
      .map((a) => a.finished),
  );

document.addEventListener("astro:after-swap", () => {
  for (const element of document.querySelectorAll("[data-enter]"))
    element.removeAttribute("data-enter");
});

document.addEventListener("astro:page-load", () => {
  stop?.();
  const blocks = new Set(document.querySelectorAll("[data-enter] > *"));
  let together = 0;
  stop = inView(
    ".rule, .mark, .circled, [data-enter] > *",
    (element) => {
      if (!together) queueMicrotask(() => (together = 0));
      (element as HTMLElement).style.setProperty("--d", `${together++ * 50}ms`);
      const restore =
        blocks.has(element) &&
        !reduced.matches &&
        split(element as HTMLElement);
      element.classList.add("in");
      if (restore)
        requestAnimationFrame(() => arrived(element).then(restore, () => {}));
    },
    { margin: "0px 0px -8% 0px" },
  );
});
