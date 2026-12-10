export const TONES = [
  { id: "Harsh Tech Lead", label: "Strict & direct" },
  { id: "Friendly Microsoft HR", label: "Warm & structured" },
  { id: "Chaotic Startup Founder", label: "Fast & casual" },
];

export function toneLabel(persona) {
  return TONES.find((t) => t.id === persona)?.label || "Professional";
}

// Keep the name in step with server/ai/interviewer.js.
export const INTERVIEWER_NAME = "Sakshi";

export function interviewerJobTitle(interviewType) {
  return interviewType === "HR & Culture" ? "HR Manager" : "Senior Engineer";
}

export function interviewerTitle(company, interviewType) {
  const co = !company || company === "Agnostic" ? "" : ` at ${company}`;
  return `${INTERVIEWER_NAME}, ${interviewerJobTitle(interviewType)}${co}`;
}

export function interviewerPromptRole(persona, interviewType, companyLabel, tagline, role) {
  const tone = toneLabel(persona).toLowerCase();
  return `A ${tone} ${interviewType} interviewer at ${companyLabel} (${tagline}), for a ${role} position. Do not mention Microsoft, a tech-lead title, or any company other than ${companyLabel}.`;
}
