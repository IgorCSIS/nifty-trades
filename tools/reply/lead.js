/* The words. Everything the two phones show is built here from what the visitor typed. */

export const SAMPLE = { shop: "East County Comfort", name: "Maria", job: "AC not cooling", town: "El Cajon", urgency: "Emergency" };
export const PHONE = "(619) 555‑0148";
export const WORDING = {
  call: "Hi, this is {shop}. Sorry we missed your call, we're on a job. What's going on, and is it an emergency or flexible timing?",
  form: "Hi {name}, this is {shop}. We got your request about {job}. Emergency or flexible timing? Reply to this text and we'll lock a window.",
};

/** "AC not cooling" stays as it is, "Water heater leaking" becomes "water heater leaking" mid-sentence. */
export function midSentence(text) {
  return /^[A-Z][a-z]/.test(text) ? text[0].toLowerCase() + text.slice(1) : text;
}
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Fill a template. An empty box falls back to the sample, so no message ever has a hole in it. */
export function clean(input) {
  const out = {};
  for (const key of Object.keys(SAMPLE)) out[key] = (input[key] || "").trim().replace(/\s+/g, " ").replace(/[.]+$/, "") || SAMPLE[key];
  return out;
}
export function fill(template, lead) {
  const values = { ...lead, job: midSentence(lead.job) };
  return template.replace(/\{(shop|name|job|town)\}/g, (_, key) => values[key]).trim();
}

/** What the customer writes back. On a missed call this is the first time the shop hears the job. */
export function answer(source, lead) {
  const when = lead.urgency === "Emergency" ? "It's an emergency" : "Timing is flexible";
  return source === "call" ? `${capital(lead.job)}, I'm in ${lead.town}. ${when}. This is ${lead.name}, by the way.` : `${when}. Thanks for getting back so fast.`;
}
export function alertRows(source, lead) {
  return [source === "call" ? ["From", PHONE] : ["Name", lead.name], ["Job", capital(lead.job)], ["Town", capital(lead.town)], ["Timing", lead.urgency]];
}

/** How a carrier counts a text: 160 plain characters, or 70 once an emoji or curly quote is in it. */
const PLAIN = /^[\n\r !"#$%&'()*+,\-./0-9:;<=>?@A-Z_a-z£¥èéùìòÇØøÅåÆæßÉ¤¡ÄÖÑÜ§¿äöñüàΔΦΓΛΩΠΨΣΘΞ^{}\\[~\]|€]*$/;
export function countText(text) {
  const plain = PLAIN.test(text);
  const length = plain ? text.length + (text.match(/[\^{}\\[~\]|€]/g) || []).length : text.length;
  const [one, many] = plain ? [160, 153] : [70, 67];
  return { length, plain, parts: length <= one ? 1 : Math.ceil(length / many) };
}
