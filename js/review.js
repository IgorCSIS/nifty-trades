/** Review Ask: one ask, one reminder at most, then a thank-you. Nothing is sent. */
import { at, el } from "./shared.js";

const SHOP = "East County Comfort";
const JOBS = [
  { name: "Maria", job: "AC repair" },
  { name: "Daniel", job: "furnace tune-up" },
  { name: "Karen", job: "mini-split install" },
];
const STAGES = [
  { ms: 300, stamp: "Sent", title: "The ask", real: "Right after you mark the job done",
    text: (j) => [`Hi ${j.name}, it’s ${SHOP}. Thanks for having us out for the ${j.job}. If you have a minute, an honest Google review helps a small local shop a lot: `, el("u", "", "your review link"), " Reply STOP to opt out."] },
  { ms: 4000, stamp: "Sent once", title: "One reminder", real: "2 days later, only if the link was not tapped",
    text: (j) => [`Hi ${j.name}, ${SHOP} again. Quick reminder in case the link got buried: `, el("u", "", "your review link"), " No pressure, and thanks either way."] },
  { ms: 8000, stamp: "Tapped", title: "The tap", real: "Whenever they get to it",
    text: (j) => [`${j.name} opens your page and taps through to Google to write the review.`] },
  { ms: 11000, stamp: "Sent", title: "The thank-you", real: "Right after the tap, then no more asks",
    text: (j) => [`Thanks, ${j.name}. We appreciate you taking the time. Call us anytime you need us. ${SHOP}`] },
];

export function initReview() {
  const days = document.getElementById("review-days"), button = document.getElementById("run-review"), status = document.getElementById("review-status"), star = document.getElementById("big-star");
  const radios = [...document.querySelectorAll("[name=rjob]")];
  const label = button.querySelector(".obj-label");
  const job = () => JOBS[radios.find((r) => r.checked).value];

  function draw() {
    days.style.setProperty("--p", 0);
    star.classList.remove("shine");
    days.replaceChildren(...STAGES.map((s) => el("li", "", el("h3", "", s.title), el("p", "real", s.real), el("p", "note-card", ...s.text(job())), el("i", "stamp", s.stamp))));
  }

  async function run() {
    button.disabled = true;
    radios.forEach((r) => (r.disabled = true));
    draw();
    label.textContent = "Two days go by";
    status.textContent = "The job is marked done.";
    const start = performance.now();
    for (const [i, stage] of STAGES.entries()) {
      await at(start, stage.ms);
      days.children[i].classList.add("done");
      days.style.setProperty("--p", i === 3 ? 1 : i / 4 + 0.02);
      status.textContent = `${stage.title}: ${stage.real.toLowerCase()}.`;
    }
    star.classList.add("shine");
    status.textContent = `${job().name} was asked once, reminded once and thanked. That is all they get.`;
    label.textContent = "Run it again";
    button.disabled = false;
    radios.forEach((r) => (r.disabled = false));
  }

  radios.forEach((r) => r.addEventListener("change", () => { draw(); label.textContent = "Mark the job done"; status.textContent = "Two days play out in about 11 seconds."; }));
  button.addEventListener("click", run);
  draw();
}
