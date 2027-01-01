import { initReply } from "./reply.js";
import { initFollowUp } from "./follow-up.js";
import { initReview } from "./review.js";
import { initBooks } from "./books.js";
import { calm } from "./shared.js";

const runLead = initReply();
initFollowUp();
initReview();
initBooks();

// The first button on the page rings the shop and takes you to it.
document.querySelector("[data-run-lead]").addEventListener("click", () => setTimeout(runLead, calm ? 0 : 700));

// The object in the header stands up when its section is on screen.
const links = [...document.querySelectorAll(".rail a, .top-price")];
const sections = links.map((a) => document.querySelector(a.hash));
function mark() {
  const line = innerHeight * 0.45;
  document.body.classList.toggle("at-hero", scrollY < innerHeight * 0.55);
  let here = -1;
  sections.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    if (r.top < line && r.bottom > line) here = i;
  });
  links.forEach((a, i) => (i === here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
}
let due = false;
addEventListener("scroll", () => {
  if (due) return;
  due = true;
  requestAnimationFrame(() => { due = false; mark(); });
}, { passive: true });
mark();

// Buttons show their move once, and objects are set down on the page, the first time they are seen.
if (!calm) {
  const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    seen.unobserve(target);
    if (target.matches("[data-prop]")) return target.classList.add("set-down");
    setTimeout(() => target.classList.add("is-moving"), 700);
    setTimeout(() => target.classList.remove("is-moving"), 2300);
  }), { threshold: 0.6 });
  document.querySelectorAll("[data-object],[data-prop]").forEach((el) => seen.observe(el));
}
