/** Instant Lead Response, run in real time: 0, 8 and 12 seconds. Nothing is sent. */
import { at, calm, el } from "./shared.js";

const SHOP = "East County Comfort";
const LEADS = {
  call: {
    first: ["note", "Called at 9:12. No answer, no voicemail."],
    reply: `Hi, this is ${SHOP}. Sorry we missed your call, we’re on a job. What’s going on, and is it an emergency or flexible timing?`,
    answer: "AC not cooling, we’re in El Cajon. Emergency, it is 95 out. This is Maria by the way.",
    title: "Missed call, already answered",
    rows: [["From", "(619) 555-0148"], ["Job", "AC not cooling"], ["City", "El Cajon"], ["Urgency", "Emergency"]],
  },
  form: {
    first: ["note", "Filled in your website form: AC not cooling, El Cajon."],
    reply: `Hi Maria, this is ${SHOP}. We got your request about the AC not cooling. Emergency or flexible timing? Reply to this text and we’ll lock a window.`,
    answer: "Emergency. It is 95 out and the house is not cooling.",
    title: "New lead, already answered",
    rows: [["Name", "Maria Lopez"], ["Job", "AC not cooling"], ["City", "El Cajon"], ["Urgency", "Emergency"]],
  },
};

export function initReply() {
  const $ = (id) => document.getElementById(id);
  const customer = $("customer-thread"), owner = $("owner-thread"), clock = $("lead-clock"), status = $("lead-status"), button = $("run-lead");
  const radios = [...document.querySelectorAll("[name=source]")];
  const label = button.querySelector(".obj-label");
  let running = false;

  // The dial is one lap of 12 seconds.
  const turn = (s) => ($("lead-hand").style.rotate = `${s * 30}deg`);
  const say = (kind, text) => customer.append(el("p", `msg ${kind}`, text));
  const done = (name) => document.querySelector(`[data-mark=${name}]`).classList.add("done");

  function reset() {
    customer.replaceChildren();
    owner.replaceChildren(el("p", "msg note", "Nothing yet. You are on a job."));
    document.querySelectorAll("#lead-marks li").forEach((li) => li.classList.remove("done"));
    clock.textContent = "0";
    turn(0);
    clock.parentElement.classList.remove("hit");
    $("lock-time").textContent = "9:12";
  }

  async function run() {
    if (running) return;
    running = true;
    const lead = LEADS[radios.find((r) => r.checked).value];
    button.disabled = true;
    radios.forEach((r) => (r.disabled = true));
    label.textContent = "Ringing";
    reset();
    const start = performance.now();
    const tick = setInterval(() => {
      const s = Math.min(12, (performance.now() - start) / 1000);
      clock.textContent = String(Math.floor(s));
      turn(calm ? Math.floor(s) : s);
    }, 50);

    say(...lead.first); done("received");
    status.textContent = "A lead just came in.";
    await at(start, 1500);
    const typing = el("p", "msg mine typing", el("i"), el("i"), el("i"));
    typing.setAttribute("aria-hidden", "true");
    customer.append(typing);
    await at(start, 8000);
    typing.remove(); say("mine", lead.reply); done("reply");
    clock.parentElement.classList.add("hit");
    status.textContent = "Answered at 8 seconds.";
    await at(start, 10000);
    say("theirs", lead.answer);
    await at(start, 12000);
    const rows = el("dl");
    lead.rows.forEach(([k, v]) => rows.append(el("dt", "", k), el("dd", "", v)));
    owner.replaceChildren(el("div", "alert", el("b", "", lead.title), rows));
    done("notify");
    clearInterval(tick);
    clock.textContent = "12";
    turn(12);
    status.textContent = "Maria has an answer and you have the job, all in 12 seconds.";
    label.textContent = "Ring it again";
    button.disabled = false;
    radios.forEach((r) => (r.disabled = false));
    running = false;
  }

  // Before anyone presses it, the phone shows how a finished run looks.
  function rest() {
    reset();
    const lead = LEADS[radios.find((r) => r.checked).value];
    say(...lead.first); say("mine", lead.reply);
    label.textContent = "Ring the shop";
    status.textContent = "It runs in real time and takes 12 seconds.";
  }
  radios.forEach((r) => r.addEventListener("change", rest));
  button.addEventListener("click", run);
  rest();
  return run;
}
