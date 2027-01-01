/* Each room holds the real tool in a frame. This shows only its working part and lets the page grow to fit it. */
const WIDE = `@media(min-width:1001px){.scene .stage{width:min(100vw,1760px,max(900px,calc((var(--host) - var(--above) - var(--below))*1.77778)))!important}}
html,body{min-height:0!important;height:auto!important;overflow:hidden!important}[data-off]{display:none!important}`;
const bar = () => document.querySelector(".top").offsetHeight;

function furnish(frame) {
  const win = frame.contentWindow, doc = frame.contentDocument;
  if (!doc?.body) { frame.classList.add("on"); return; } // the browser keeps the frame closed: the whole tool shows instead
  const sheet = new win.CSSStyleSheet(); sheet.replaceSync(WIDE); doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
  const fit = () => {
    doc.documentElement.style.setProperty("--host", `${innerHeight - bar()}px`);
    const scene = doc.querySelector(".scene");
    doc.querySelectorAll("[data-off]").forEach((n) => { if (!scene) n.removeAttribute("data-off"); });
    for (let n = scene; n && n !== doc.body; n = n.parentElement)
      for (const s of n.parentElement.children) if (s !== n && !s.matches("script,style,link,dialog,[data-off]")) s.setAttribute("data-off", "");
    const h = Math.ceil((scene ?? doc.body).getBoundingClientRect().height);
    if (h > 200 && Math.abs(h - frame.offsetHeight) > 1) frame.style.height = `${h}px`;
    if (scene) frame.classList.add("on");
  };
  const size = new win.ResizeObserver(fit); size.observe(doc.body);
  new win.MutationObserver(() => { const s = doc.querySelector(".scene"); if (s) size.observe(s); fit(); }).observe(doc.body, { childList: true, subtree: true });
  addEventListener("resize", fit); fit();
  // A link to a part that is not in this room opens the tool's own page there.
  doc.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]"); if (!a) return;
    const to = a.getAttribute("href");
    if (/^https?:/.test(to)) { a.target = "_blank"; a.rel = "noopener"; }
    else if (to.startsWith("#") && to.length > 1) { const t = doc.getElementById(to.slice(1)); if (!t || t.closest("[data-off]")) { e.preventDefault(); location.href = frame.closest(".room").querySelector(".say a").href + to; } }
    else if (!/^(#|mailto:|sms:|tel:|blob:|data:)/.test(to)) a.target = "_top";
  }, true);
}
for (const frame of document.querySelectorAll(".room iframe")) {
  const ready = () => { const d = frame.contentDocument; if (d && d.URL === "about:blank") return; furnish(frame); };
  frame.addEventListener("load", ready);
  if (frame.contentDocument?.readyState === "complete") ready();
}

const links = [...document.querySelectorAll(".top nav a[href^='#']")];
const eye = new IntersectionObserver((seen) => seen.forEach((e) => links.find((a) => a.hash === `#${e.target.id}`)?.toggleAttribute("aria-current", e.isIntersecting)), { rootMargin: "-45% 0px -50%" });
links.forEach((a) => eye.observe(document.querySelector(a.hash)));
