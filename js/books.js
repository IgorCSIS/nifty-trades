/** Job Cost Odd-One-Out: made-up jobs, real arithmetic. Every dot is one job. */
import { buildBook } from "./books-data.js";
import { findOddOne } from "./books-detect.js";
import { el } from "./shared.js";

const money = (v) => `$${Math.round(v).toLocaleString("en-US")}`;
const LINES = [
  { key: "laborHours", name: "Labor", show: (v) => `${v} hours` },
  { key: "materials", name: "Materials", note: "same as the invoices", show: money },
  { key: "permits", name: "Permits", show: money },
  { key: "driveMinutes", name: "Drive time", show: (v) => `${v} min` },
];

export function initBooks() {
  const $ = (id) => document.getElementById(id);
  const chart = $("chart"), finding = $("finding"), find = $("find-odd"), table = $("jobs-table");
  const tip = el("div", "tip");
  tip.hidden = true;
  let book;

  function draw(seed) {
    book = buildBook(seed);
    chart.classList.remove("found");
    chart.replaceChildren(tip);
    LINES.forEach((line) => {
      const values = book.jobs.map((j) => j[line.key]);
      const low = Math.min(...values), high = Math.max(...values);
      const strip = el("div", "strip");
      book.jobs.forEach((job) => {
        const dot = el("span", "dot");
        dot.dataset.job = job.id;
        dot.style.left = `${2 + 96 * ((job[line.key] - low) / (high - low || 1))}%`;
        dot.addEventListener("pointerenter", () => {
          tip.textContent = `Job ${job.id}, ${job.work}: ${line.show(job[line.key])}`;
          tip.hidden = false;
          const a = dot.getBoundingClientRect(), b = chart.getBoundingClientRect(), half = tip.offsetWidth / 2;
          tip.style.left = `${Math.min(b.width - half, Math.max(half, a.left - b.left + a.width / 2))}px`;
          tip.style.top = `${a.top - b.top + a.height / 2}px`;
        });
        dot.addEventListener("pointerleave", () => (tip.hidden = true));
        strip.append(dot);
      });
      strip.append(el("div", "ends", el("span", "", line.show(low)), el("span", "", line.show(high))));
      const name = el("b", "", line.name);
      if (line.note) name.append(el("small", "", line.note));
      const row = el("div", "row", name, strip);
      row.dataset.line = line.key;
      chart.append(row);
    });
    const head = el("tr", "", ...["Job", "Work", "Labor", "Materials", "Invoice", "Permits", "Drive", "Total"].map((h) => el("th", "", h)));
    table.replaceChildren(el("thead", "", head), el("tbody", "", ...book.jobs.map((j) => {
      const tr = el("tr", "", ...[j.id, `${j.work}, ${j.town}`, `${j.laborHours} h`, money(j.materials), money(j.parts), money(j.permits), `${j.driveMinutes} min`, money(j.total)].map((v) => el("td", "", v)));
      tr.dataset.job = j.id;
      return tr;
    })));
    finding.replaceChildren(el("h3", "", "Can you spot it?"), el("p", "", "One of these 24 jobs has a line that does not match the rest. Look along each row for the dot sitting on its own, or let the level find it."));
  }

  function reveal() {
    const { job, oddLine } = findOddOne(book.jobs);
    const line = LINES.find((l) => l.key === oddLine.columns[0].key);
    chart.classList.add("found");
    document.querySelectorAll(`#books [data-job="${job.id}"]`).forEach((n) => n.classList.add("odd"));
    chart.querySelector(`[data-line=${line.key}]`).classList.add("hit");
    // Quote the same figures the dots show.
    const others = book.jobs.filter((j) => j.id !== job.id).map((j) => j[line.key]);
    const verb = line.key === "driveMinutes" || line.key === "laborHours" ? "came to" : "cost";
    finding.replaceChildren(
      el("h3", "", `Job ${job.id}: ${job.work}, ${job.town}`),
el("p", "", `${line.name} ${verb} ${line.show(job[line.key])}. The other ${others.length} jobs run from ${line.show(Math.min(...others))} to ${line.show(Math.max(...others))}. It could be a typo or a real expense, and now you know which job to open.`),
    );
  }

  find.addEventListener("click", reveal);
  $("new-book").addEventListener("click", () => draw(Math.floor(Math.random() * 2 ** 31)));
  draw(7);
}
