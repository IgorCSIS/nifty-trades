/* The words and the rules. Both pages read from here, so the demo and the customer page never disagree. */
export const SAMPLE = { shop: "East County Comfort", job: "AC repair", name: "Maria" };
export const DEFAULTS = {
  text: {
    ask: "Hi {first_name}, it's {company}. Thanks for having us out for the {job}. If you have a minute, an honest Google review helps a small local shop a lot: {review_link} Reply STOP to opt out.",
    reminder: "Hi {first_name}, {company} again. Quick reminder in case the link got buried: {review_link} No pressure, and thanks either way.",
    thanks: "Thanks, {first_name}. We appreciate you taking the time. Call us anytime you need us. {company}",
  },
  email: {
    askSubject: "Quick ask after your {job}",
    ask: "Hi {first_name},\n\nThanks for choosing {company} for your {job}. If you have a minute, an honest review on Google helps your neighbors find a local shop they can trust.\n\nLeave a review: {review_link}\n\nThanks,\n{company}",
    reminderSubject: "A quick reminder from {company}",
    reminder: "Hi {first_name},\n\nJust a reminder in case our last note got buried. If you have a minute, here's the link: {review_link}\n\nNo pressure either way. Thanks again for having us out.\n\n{company}",
    thanksSubject: "Thank you from {company}",
    thanks: "Hi {first_name},\n\nThanks for taking the time. It means a lot to a small shop like ours. If anything comes up with your {job}, call us.\n\n{company}",
  },
};
export const KEYS = { words: "reviewAsk.v1", setup: "reviewAsk.setup" };
export const MAX = 600;

/** Wording that breaks Google's review policy: trading something for a review, or asking only happy customers. */
const BLOCKED = ["gift card", "discount", "coupon", "% off", "free ", "raffle", "giveaway", "reward", "in exchange", "5-star", "5 star", "five star", "only if you", "if you were happy", "if you loved", "if you had a great"];
export const blocked = (text) => BLOCKED.find((phrase) => text.toLowerCase().includes(phrase))?.trim() || "";

/** Why a message cannot go out as written, or an empty string when it can. */
export function problem(part, text) {
  const bad = blocked(text);
  if (bad) return `Google does not allow “${bad}” in a review ask. Ask everyone the same way, and offer nothing for it.`;
  if (!text.trim()) return "This message is empty.";
  if ((part === "ask" || part === "reminder") && !text.includes("{review_link}")) return "Add {review_link}, or there is nothing for them to tap.";
  return "";
}

export function clean(input) {
  const out = {};
  for (const key of Object.keys(SAMPLE)) out[key] = String(input[key] ?? "").trim().replace(/\s+/g, " ") || SAMPLE[key];
  return out;
}
export const link = (shop) => `review.example/${shop.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "your-shop"}`;
const mid = (job) => (/^[A-Z][a-z]/.test(job) ? job[0].toLowerCase() + job.slice(1) : job);
export function fill(template, s) {
  const values = { first_name: s.name, company: s.shop, job: mid(s.job), review_link: link(s.shop) };
  return template.replace(/\{(first_name|company|job|review_link)\}/g, (_, key) => values[key]).replace(/([.!?])\.(?=\s|$)/g, "$1").trim();
}

/** Saved wording, checked field by field. Anything damaged, too long or against the rules falls back to the default. */
export function savedWords() {
  const out = structuredClone(DEFAULTS);
  try {
    const kept = JSON.parse(localStorage.getItem(KEYS.words) || "null");
    for (const channel of Object.keys(out)) for (const key of Object.keys(out[channel])) {
      const value = kept?.[channel]?.[key];
      if (typeof value === "string" && value.length <= MAX && !problem(key, value)) out[channel][key] = value;
    }
  } catch { /* start from the defaults */ }
  return out;
}
export function savedSetup() {
  try { const kept = JSON.parse(localStorage.getItem(KEYS.setup) || "null"); return kept && typeof kept === "object" ? kept : {}; } catch { return {}; }
}
