/** Lead Follow-up: the same draft engine the free tool uses, on three sample leads. */
import { buildDraft } from "./followup-drafts.js";
import { el } from "./shared.js";

const base = { phone: "", email: "", source: "", submittedAt: "" };
const LEADS = [
  { ...base, name: "Dan Whitfield", projectType: "Bathroom remodel", city: "La Mesa", timeline: "As soon as possible", details: "Hall bath, shower pan is leaking into the hallway subfloor. Need this handled fast.", color: "#C24A20" },
  { ...base, name: "Marisol Reyna", projectType: "Kitchen remodel", city: "El Cajon", timeline: "1 to 3 months", details: "Galley kitchen, want to take out the wall to the dining room. Cabinets are original 1978.", color: "#1B3E5E" },
  { ...base, name: "Priya Raman", projectType: "ADU or garage conversion", city: "Santee", timeline: "3 to 6 months", details: "Detached 600 sq ft ADU in the back yard for my mother. Lot is flat, alley access.", color: "#93A67C" },
];

export function initFollowUp() {
  const $ = (id) => document.getElementById(id);
  const cards = $("lead-cards"), out = $("draft"), subject = $("draft-subject"), count = $("draft-count"), copy = $("copy-draft");
  const label = copy.querySelector(".obj-label");
  let pick = 0;

  LEADS.forEach((lead, i) => {
    const input = Object.assign(el("input"), { type: "radio", name: "lead", checked: i === 0 });
    input.addEventListener("change", () => { pick = i; draw(); });
    const card = el("label", "job", input, el("i", "pin"), el("span", "", el("b", "", lead.name.split(" ")[0]), el("em", "", lead.projectType.split(" ")[0]), el("em", "", i ? lead.timeline : "This week")));
    card.style.setProperty("--c", lead.color);
    cards.append(card);
  });

  function draw() {
    const kind = document.querySelector("[name=kind]:checked").value;
    const who = { ownerName: $("owner-name").value.trim() || "Marcus", companyName: $("owner-company").value.trim() || "your company", phone: "(619) 555-0180" };
    const draft = buildDraft(LEADS[pick], who);
    const text = kind === "sms" ? draft.sms : draft.body;
    out.classList.toggle("email", kind === "email");
    if (kind === "email") out.tabIndex = 0; else out.removeAttribute("tabindex");
    subject.hidden = kind === "sms";
    subject.textContent = draft.subject;
    count.textContent = kind === "email" ? "" : draft.smsOverLimit ? `${draft.smsLength} characters, sends as two texts` : `${draft.smsLength} characters, one text`;
    // Underline what the visitor typed, so the change is easy to see.
    out.replaceChildren();
    let rest = text;
    while (rest) {
      const hits = [who.companyName, who.ownerName].map((w) => [rest.indexOf(w), w]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
      if (!hits.length) { out.append(rest); break; }
      const [i, w] = hits[0];
      out.append(rest.slice(0, i), el("mark", "", w));
      rest = rest.slice(i + w.length);
    }
    out.dataset.text = kind === "sms" ? text : `Subject: ${draft.subject}\n\n${text}`;
    label.textContent = "Copy this draft";
  }

  document.querySelectorAll("[name=kind]").forEach((r) => r.addEventListener("change", draw));
  [$("owner-name"), $("owner-company")].forEach((i) => i.addEventListener("input", draw));
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(out.dataset.text);
      label.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(out);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      label.textContent = "Selected, now copy";
    }
  });
  draw();
}
