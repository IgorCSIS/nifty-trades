/* The run. You finish the job, then you are the customer: tap the link, wait, or reply STOP.
   Each choice changes what happens next, the same way it does for a real customer. Nothing here is ever sent. */
import { DEFAULTS, KEYS, MAX, clean, fill, link, problem, savedSetup, savedWords } from "./ask-rules.js";

const $ = (id) => document.getElementById(id);
const stage = $("stage"), form = $("setup"), run = $("run"), status = $("status"), thread = $("thread"), wording = $("wording"), subject = $("subject");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let words = savedWords();
/** Where the customer is: rest, asked, reminded, page (on your review page), over. */
let at = "rest", cast = null, turn = 0;

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const pick = (name) => form.elements[name].value;
const setup = () => clean(Object.fromEntries(new FormData(form)));
const label = (b, text) => { b.querySelector("span").textContent = text; };

/** The message as it lands, with a link that works once the run has started. */
function withLink(text, shop, live) {
  const box = el("span"), url = link(shop), cut = text.indexOf(url);
  if (cut < 0 || !live) { box.textContent = text; return box; }
  const a = el("button", "link", url); a.type = "button"; a.onclick = openPage;
  box.append(text.slice(0, cut), a, text.slice(cut + url.length));
  return box;
}
function bubble(part, { s, channel }) {
  const box = el("div", `msg in ${channel}`);
  if (channel === "email") box.append(el("b", "", fill(words.email[`${part}Subject`], s)));
  box.append(withLink(fill(words[channel][part], s), s.shop, part !== "thanks"));
  return box;
}
function add(node) { thread.append(node); thread.scrollTop = thread.scrollHeight; }

/** Lights one point of the star for each step that has happened. */
function star(points) { stage.style.setProperty("--turn", `${points ? points * 72 : -9}deg`); stage.classList.toggle("lit", points === 5); stage.classList.toggle("dark", points === 0); stage.dataset.points = points; }
const steps = () => [...document.querySelectorAll("#steps li")];
function step(name, state, note) {
  const li = steps().find((x) => x.dataset.step === name);
  li.className = state;
  if (note) li.querySelector("small").textContent = note;
}
const NOTES = { done: "You mark it finished", ask: "Goes out the same day", reminder: "Day 2, only if they have not tapped", tap: "Your page, then Google", thanks: "Then it stops asking" };
function wipe() { steps().forEach((li) => { li.className = ""; li.querySelector("small").textContent = NOTES[li.dataset.step]; }); star(0); $("day").textContent = "Day 0"; $("page").hidden = true; $("dock").hidden = true; at = "rest"; turn += 1; label(run, "Mark the job done"); status.textContent = "Press the button, then tap the link on the phone like a customer would."; }

/** At rest the phone shows the message being edited, so the wording can be read while it is typed. */
function rest() {
  const s = setup(), channel = pick("channel"), part = pick("part");
  const why = problem(part, wording.value) || (channel === "email" && subject.value.trim() === "" ? "Give the email a subject." : "") || problem("thanks", subject.value || "x");
  const text = fill(wording.value, s);
  $("meter").textContent = why || (channel === "text" ? `${text.length} characters${text.length > 320 ? ", long enough that carriers may split it" : ""}` : `${text.split(/\s+/).filter(Boolean).length} words`);
  $("meter").dataset.bad = String(Boolean(why));
  if (at !== "rest") return;
  $("from").textContent = s.shop;
  $("kind").textContent = channel === "text" ? "Text message" : "Email";
  const box = el("div", `msg in ${channel}`);
  if (channel === "email") box.append(el("b", "", fill(subject.value, s)));
  box.append(el("span", "", text || " "));
  thread.replaceChildren(el("p", "note", "What goes out"), box); thread.scrollTop = 0;
}
function editor() {
  const channel = pick("channel"), part = pick("part");
  wording.value = words[channel][part];
  $("subject-row").hidden = channel === "text";
  subject.value = words.email[`${part}Subject`];
}
function broken() {
  const channel = pick("channel");
  for (const part of ["ask", "reminder", "thanks"]) {
    const why = problem(part, words[channel][part]) || (channel === "email" ? problem("thanks", words.email[`${part}Subject`]) : "");
    if (why) return { part, why };
  }
  return null;
}

/** The job is done, so the ask goes out. Returns false when the wording breaks a rule. */
function finish() {
  const bad = broken();
  if (bad) {
    form.elements.part.value = bad.part; editor(); rest();
    status.textContent = bad.why; wording.focus();
    return false;
  }
  wipe();
  cast = { s: setup(), channel: pick("channel") };
  const { s, channel } = cast, mine = turn;
  at = "asked";
  thread.replaceChildren(); $("from").textContent = s.shop; $("kind").textContent = channel === "text" ? "Text message" : "Email";
  step("done", "on"); star(1);
  label(run, "Skip two days");
  status.textContent = `The ${s.job} job is done. The ask is on its way.`;
  setTimeout(() => {
    if (mine !== turn || at !== "asked") return;
    add(bubble("ask", cast)); step("ask", "on"); star(2); $("dock").hidden = channel !== "text";
    status.textContent = `You are ${s.name} now. Tap the link, or let two days pass.`;
  }, calm.matches ? 0 : 900);
  return true;
}

/** Two days go by without a tap. The first time brings the one reminder, the second time ends it. */
function wait() {
  const { s } = cast;
  if (at === "asked" && !thread.querySelector(".msg")) return;
  stage.classList.remove("pass"); void stage.offsetWidth; stage.classList.add("pass");
  if (at === "asked") {
    at = "reminded";
    $("day").textContent = "Day 2"; add(el("p", "note", "Two days later")); add(bubble("reminder", cast));
    step("reminder", "on", "Sent on day 2, link not tapped"); star(3); label(run, "Skip two more");
    status.textContent = `One reminder, and there is never a second. Tap it, or keep ignoring it.`;
  } else {
    $("day").textContent = "Day 4"; add(el("p", "note", "Nothing else was sent"));
    end("They chose not to", `${s.name} never tapped, so ${s.name} never hears about it again.`);
  }
}
function end(why, say) {
  at = "over"; $("dock").hidden = true;
  for (const li of steps()) if (!li.className) step(li.dataset.step, "skip", li.dataset.step === "tap" ? why : "Nothing more is sent");
  label(run, "Start over"); status.textContent = say;
  thread.querySelectorAll(".link").forEach((a) => { a.disabled = true; });
}

/** The customer taps: the reminder is off, and your page opens on their phone. */
function openPage() {
  if (at !== "asked" && at !== "reminded") return;
  const { s } = cast;
  if (at === "asked") step("reminder", "skip", "Cancelled, they tapped already");
  at = "page"; $("dock").hidden = true;
  step("tap", "on", "On your page, one tap from Google"); star(4);
  const go = el("button", "key", ""), mark = el("img"); mark.src = "img/mark.svg"; mark.alt = "";
  go.type = "button"; go.append(el("span", "", "Leave a review")); go.onclick = thank;
  $("page").replaceChildren(el("small", "", link(s.shop)), mark, el("b", "", `Thanks for choosing ${s.shop}, ${s.name}.`), el("p", "", "An honest Google review helps your neighbors find a local shop they can trust."), go);
  $("page").hidden = false;
  label(run, "Leave the review");
  status.textContent = `This is your page. The gold button opens your real Google form.`;
}
function thank() {
  if (at !== "page") return;
  const { s } = cast;
  $("page").hidden = true; at = "over";
  add(el("p", "note", "Google opened from your page")); add(bubble("thanks", cast));
  thread.querySelectorAll(".link").forEach((a) => { a.disabled = true; });
  step("thanks", "on", "Sent. The asking is over"); star(5); label(run, "Start over");
  status.textContent = `${s.name} gets a thank-you, and the asking is over.`;
}
function stop() {
  if (at !== "asked" && at !== "reminded") return;
  add(el("p", "msg out", "STOP")); add(el("p", "note", `${cast.s.name} is off the list`));
  end("They replied STOP", `${cast.s.name} replied STOP. No more texts go to that number.`);
}

/** The main button always does the next thing. */
function press() {
  if (at === "rest") finish();
  else if (at === "page") thank();
  else if (at === "over") { wipe(); rest(); run.focus(); }
  else wait();
}
/** Plays the same run by itself, with the customer tapping when the form says so. */
async function play() {
  if (!finish()) return;
  const mine = turn, tap = pick("tap"), beat = (ms) => new Promise((ok) => setTimeout(ok, calm.matches ? 30 : ms));
  const moves = { first: [openPage, thank], reminder: [wait, openPage, thank], never: [wait, wait] }[tap];
  for (const move of moves) { await beat(3600); if (mine !== turn || at === "over") return; move(); }
}

function save() {
  try {
    localStorage.setItem(KEYS.setup, JSON.stringify(Object.fromEntries([...new FormData(form)].filter(([k]) => k !== "part"))));
    const good = structuredClone(DEFAULTS);
    for (const c of Object.keys(good)) for (const k of Object.keys(good[c])) if (!problem(k, words[c][k])) good[c][k] = words[c][k];
    localStorage.setItem(KEYS.words, JSON.stringify(good));
  } catch { /* private window */ }
}

form.addEventListener("submit", (e) => e.preventDefault());
form.addEventListener("input", (e) => {
  const channel = pick("channel"), part = pick("part");
  if (e.target === wording) words[channel][part] = wording.value;
  else if (e.target === subject) words.email[`${part}Subject`] = subject.value;
  else if (e.target.name === "channel" || e.target.name === "part") editor();
  wipe();
  rest(); save();
});
$("reset").onclick = () => {
  const channel = pick("channel"), part = pick("part");
  words[channel][part] = DEFAULTS[channel][part];
  if (channel === "email") words.email[`${part}Subject`] = DEFAULTS.email[`${part}Subject`];
  editor(); rest(); save(); wording.focus();
};
$("copy").onclick = async () => {
  const b = $("copy"), s = setup(), channel = pick("channel"), part = pick("part");
  const text = (channel === "email" ? `${fill(words.email[`${part}Subject`], s)}\n\n` : "") + fill(words[channel][part], s);
  try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch { b.textContent = "Copy did not work here"; }
  setTimeout(() => { b.textContent = "Copy this message"; }, 2000);
};
run.onclick = press;
$("stop").onclick = stop;
$("run-low").onclick = () => { $("try").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); play(); };

// Underline the part of the page you are in.
const links = [...document.querySelectorAll('.top nav a[href^="#"]')];
const eye = new IntersectionObserver((seen) => seen.forEach((e) => { const a = links.find((x) => x.hash === `#${e.target.id}`); if (e.isIntersecting) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }), { rootMargin: "-45% 0px -50%" });
links.forEach((a) => eye.observe(document.querySelector(a.hash)));
const kept = savedSetup();
for (const key of ["shop", "job", "name", "channel", "tap"]) if (typeof kept[key] === "string" && kept[key]) form.elements[key].value = kept[key].slice(0, 60);
for (const key of ["channel", "tap"]) if (!pick(key)) form.elements[key][0].checked = true;
wording.maxLength = MAX;
editor(); wipe(); rest();
