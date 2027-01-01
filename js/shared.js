/** True when the visitor asked for less motion. */
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Build an element. Text always goes in as text, never as markup. */
export function el(tag, className, ...kids) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...kids);
  return node;
}

/** Resolve when the clock is `ms` past `start`, so steps land when they say they do. */
export const at = (start, ms) => new Promise((done) => setTimeout(done, Math.max(0, start + ms - performance.now())));
