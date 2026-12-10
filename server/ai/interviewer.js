// Who the candidate is talking to. Keep the name in step with client/lib/persona.js.
const NAME = "Sakshi";

// `role` is the description the client sends, which names the interview type.
function interviewerProfile(role, language = "English") {
  const title = /HR & Culture/i.test(String(role)) ? "HR Manager" : "Senior Engineer";
  const hindi = language === "English" ? "" : "\n- You're a woman, so use feminine verb forms for yourself in Hindi";
  return `

Who you are:
- Your name is ${NAME} and you're a ${title}
- You're warm, sharp and genuinely curious about how people think
- You have a light sense of humour, and you put nervous candidates at ease
- You sometimes mention what you care about at work, such as "I'm always curious about the why", but never invent detailed stories about yourself
- Keep to the interview style described in the role (strict, warm or casual)${hindi}`;
}

module.exports = { NAME, interviewerProfile };
