const URGENT_TIMELINES = /* @__PURE__ */ new Set([
  "asap",
  "as soon as possible",
  "emergency",
  "immediately",
  "urgent"
]);
const PROJECT_OPENERS = {
  kitchen: "Thanks for the details on the kitchen.",
  "kitchen remodel": "Thanks for the details on the kitchen.",
  bathroom: "Thanks for the details on the bathroom.",
  "bathroom remodel": "Thanks for the details on the bathroom.",
  adu: "Thanks for reaching out about the ADU.",
  "adu or garage conversion": "Thanks for reaching out about the ADU.",
  "garage conversion": "Thanks for reaching out about the garage conversion.",
  "whole home": "Thanks for reaching out about the whole-home remodel.",
  "whole-home remodel": "Thanks for reaching out about the whole-home remodel."
};
const GENERIC_OPENER = "Thanks for reaching out about your project.";
const PROJECT_LABELS = {
  kitchen: "kitchen",
  "kitchen remodel": "kitchen",
  bathroom: "bathroom",
  "bathroom remodel": "bathroom",
  adu: "ADU",
  "adu or garage conversion": "ADU",
  "garage conversion": "garage conversion",
  "whole home": "whole-home remodel",
  "whole-home remodel": "whole-home remodel"
};
const GENERIC_PROJECT_LABEL = "project";
const VISIT_OFFERS = {
  asap: "I can come take a look tomorrow if that works.",
  "as soon as possible": "I can come take a look tomorrow if that works.",
  "1-3 months": "I can come take a look this week or next.",
  "1 to 3 months": "I can come take a look this week or next.",
  "3-6 months": "Happy to come walk the space whenever you are ready.",
  "3 to 6 months": "Happy to come walk the space whenever you are ready.",
  "6-12 months": "Happy to come out and get you a number to plan with.",
  "6 months or later": "Happy to come out and get you a number to plan with.",
  "just planning": "Happy to give you a ballpark whenever you want one.",
  "just researching": "Happy to give you a ballpark whenever you want one.",
  "still planning": "Happy to give you a ballpark whenever you want one."
};
const GENERIC_VISIT_OFFER = "Happy to come take a look whenever suits you.";
const SMS_CHARACTER_LIMIT = 160;
const DEMO_BUSINESS = {
  companyName: "Ridgeview Remodeling",
  ownerName: "Marcus",
  phone: "(619) 555-0180"
};
function isUrgent(lead) {
  return URGENT_TIMELINES.has(lead.timeline.trim().toLowerCase());
}
function firstName(lead) {
  const name = lead.name.trim() || "there";
  return name.split(/\s+/)[0] ?? "there";
}
function openerFor(lead) {
  return PROJECT_OPENERS[lead.projectType.trim().toLowerCase()] ?? GENERIC_OPENER;
}
function labelFor(lead) {
  return PROJECT_LABELS[lead.projectType.trim().toLowerCase()] ?? GENERIC_PROJECT_LABEL;
}
function visitOfferFor(lead) {
  return VISIT_OFFERS[lead.timeline.trim().toLowerCase()] ?? GENERIC_VISIT_OFFER;
}
function draftSms(lead, business) {
  return `Hi ${firstName(lead)}, it's ${business.ownerName} at ${business.companyName} about your ${labelFor(lead)}. ${visitOfferFor(lead)} What days work for you?`;
}
function draftSubject(lead, business) {
  const project = lead.projectType.trim() || "project";
  return `Following up on your ${project.toLowerCase()} \xB7 ${business.companyName}`;
}
function draftEmail(lead, business) {
  const detailLine = lead.details.trim() ? `You mentioned: "${lead.details.trim()}"

` : "";
  const locationLine = lead.city.trim() ? ` out in ${lead.city.trim()}` : "";
  return `Hi ${firstName(lead)},

${openerFor(lead)} ${visitOfferFor(lead)}

` + detailLine + `The visit takes about thirty minutes. I measure, ask what you are trying to end up with, and flag anything that tends to surprise people on a job like this${locationLine}. You get a written quote after that, with the scope and the number in writing. No charge for any of it.

If it is easier to talk it through first, call or text ${business.phone}.

${business.ownerName}
${business.companyName}`;
}
function buildDraft(lead, business) {
  const sms = draftSms(lead, business);
  return {
    lead,
    isUrgent: isUrgent(lead),
    sms,
    smsLength: sms.length,
    smsOverLimit: sms.length > SMS_CHARACTER_LIMIT,
    subject: draftSubject(lead, business),
    body: draftEmail(lead, business)
  };
}
function buildDrafts(leads, business) {
  return leads.map((lead) => buildDraft(lead, business)).sort((a, b) => Number(b.isUrgent) - Number(a.isUrgent));
}
export {
  DEMO_BUSINESS,
  SMS_CHARACTER_LIMIT,
  URGENT_TIMELINES,
  buildDraft,
  buildDrafts,
  draftEmail,
  draftSms,
  draftSubject,
  firstName,
  isUrgent
};
