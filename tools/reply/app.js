/* The run: 0, 8 and 12 seconds on the real clock. Nothing on this page is ever sent. */
import { PHONE, SAMPLE, WORDING, alertRows, answer, clean, countText, fill } from "./lead.js";

const $ = (id) => document.getElementById(id);
const stage = $("stage"), form = $("setup"), run = $("run"), status = $("status"), count = $("count");
const customer = $("customer-thread"), owner = $("owner-thread"), wording = $("wording"), meter = $("meter");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const KEY = "instant-lead-response";
const words = { ...WORDING };
let running = false;

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const source = () => form.elements.source.value;
const lead = () => clean(Object.fromEntries(new FormData(form)));
const firstNote = (kind, l) => (kind === "call" ? `You called ${l.shop}. No answer.` : `You sent ${l.shop} a request: ${l.job}, ${l.town}.`);

function show(side) {
  stage.dataset.show = side;
  document.querySelectorAll("[data-side]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.side === side)));
}
function time() {
  const now = new Date();
  $("lock-time").textContent = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/ .M$/, "");
  $("lock-day").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

/** At rest the customer's phone previews the text, so the wording can be read while it is being typed. */
function rest() {
  if (running) return;
  const l = lead(), kind = source(), text = fill(words[kind], l);
  time();
  $("customer-shop").textContent = l.shop;
  customer.replaceChildren(el("p", "note", firstNote(kind, l)), el("p", "msg in", text || " "));
  owner.replaceChildren();
  const c = countText(text);
  meter.textContent = `${c.length} characters, ${c.parts === 1 ? "sends as one text" : `sends as ${c.parts} texts`}${c.plain ? "" : ". An emoji or curly quote cuts how much fits in one text"}`;
  meter.dataset.long = String(c.parts > 1);
}
function light(seconds) {
  stage.style.setProperty("--turn", `${seconds > 0 ? Math.min(8, seconds) * 30 + 13 : -9}deg`);
  count.textContent = String(Math.min(12, Math.floor(seconds)));
}
function mark(step) {
  document.querySelectorAll("#marks li").forEach((li, i) => li.classList.toggle("done", i < step));
}

async function start() {
  if (running) return;
  running = true;
  const l = lead(), kind = source(), text = fill(words[kind], l);
  const fields = form.querySelector("fieldset");
  fields.disabled = true;
  run.setAttribute("aria-disabled", "true");
  run.classList.add("down");
  run.querySelector("span").textContent = "Running";
  stage.classList.remove("lit", "sent");
  if (matchMedia("(max-width:820px)").matches) stage.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" });
  mark(0); light(0); show("customer"); time();
  $("customer-shop").textContent = l.shop;
  owner.replaceChildren();
  customer.replaceChildren(el("p", "note", firstNote(kind, l)));
  mark(1);
  status.textContent = kind === "call" ? "A call just rang out." : "A website request just came in.";
  const began = performance.now();
  const until = (s) => new Promise((done) => setTimeout(done, calm.matches ? 0 : Math.max(0, began + s * 1000 - performance.now())));
  let frame = 0;
  const tick = () => { light((performance.now() - began) / 1000); frame = requestAnimationFrame(tick); };
  if (!calm.matches) tick();
  try {
    await until(2);
    const dots = el("p", "msg in dots");
    dots.append(el("i"), el("i"), el("i"));
    dots.setAttribute("aria-hidden", "true");
    customer.append(dots);
    await until(8);
    dots.remove();
    customer.append(el("p", "msg in", text));
    stage.classList.add("lit");
    mark(2);
    status.textContent = `${l.name} has a text from ${l.shop}.`;
    await until(10);
    customer.append(el("p", "msg out", answer(kind, l)));
    await until(12);
    const card = el("div", "alert"), rows = el("dl");
    card.append(el("b", "", kind === "call" ? "Missed call, already answered" : "New lead, already answered"));
    alertRows(kind, l).forEach(([k, v]) => rows.append(el("dt", "", k), el("dd", "", v)));
    card.append(rows);
    owner.replaceChildren(card);
    stage.classList.add("sent");
    show("owner");
    mark(3);
    status.textContent = `${l.name} has an answer and you have the job. 12 seconds.`;
  } finally {
    cancelAnimationFrame(frame);
    light(12);
    running = false;
    fields.disabled = false;
    run.removeAttribute("aria-disabled");
    run.classList.remove("down");
    run.querySelector("span").textContent = "Ring it again";
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(new FormData(form)), words })); } catch { /* private window */ }
}
function load() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!kept) return;
    for (const key of [...Object.keys(SAMPLE), "source"]) if (typeof kept[key] === "string" && form.elements[key]) form.elements[key].value = kept[key];
    for (const key of Object.keys(words)) if (typeof kept.words?.[key] === "string") words[key] = kept.words[key];
  } catch { /* start from the sample */ }
}

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("input", (event) => {
  if (event.target === wording) words[source()] = wording.value;
  if (event.target.name === "source") wording.value = words[source()];
  if (!running) { stage.classList.remove("lit", "sent"); light(0); mark(0); run.querySelector("span").textContent = "Ring the shop"; show("customer"); }
  rest(); save();
});
$("reset").addEventListener("click", () => { words[source()] = WORDING[source()]; wording.value = words[source()]; rest(); save(); wording.focus(); });
$("copy").addEventListener("click", async () => {
  const text = fill(words[source()], lead()), b = $("copy");
  try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch { b.textContent = "Copy did not work here"; }
  setTimeout(() => (b.textContent = "Copy this text"), 2000);
});
run.addEventListener("click", start);
$("run-low").addEventListener("click", () => { $("try").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); start(); });
document.querySelectorAll("[data-side]").forEach((b) => b.addEventListener("click", () => show(b.dataset.side)));

// Underline the part of the page you are in.
const links = [...document.querySelectorAll('.top nav a[href^="#"]')];
const eye = new IntersectionObserver((seen) => seen.forEach((e) => { const a = links.find((x) => x.hash === `#${e.target.id}`); if (e.isIntersecting) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }), { rootMargin: "-45% 0px -50%" });
links.forEach((a) => eye.observe(document.querySelector(a.hash)));

load();
wording.value = words[source()];
light(0); rest();
