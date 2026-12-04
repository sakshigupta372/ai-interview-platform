export const APP_NAME = "NEXUS.AI";

const GEMINI_KEY = "nexus_gemini_key";
const LEGACY_GEMINI_KEY = "careerforge_gemini_key";

export function loadGeminiKey() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(GEMINI_KEY) || sessionStorage.getItem(LEGACY_GEMINI_KEY);
}

export function saveGeminiKey(key) {
  sessionStorage.setItem(GEMINI_KEY, key.trim());
  sessionStorage.removeItem(LEGACY_GEMINI_KEY);
}

// Parsed resume summary (name, skills, projects...) kept in this browser so the
// interview can personalise questions. The PDF itself is never stored.
const RESUME_KEY = "nexus_resume_context";

export function loadResumeContext() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(RESUME_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveResumeContext(ctx) {
  if (typeof window === "undefined") return;
  if (ctx) localStorage.setItem(RESUME_KEY, JSON.stringify(ctx));
  else localStorage.removeItem(RESUME_KEY);
}

// Enough to find an in-progress interview after a refresh. The transcript itself
// is reloaded from the server, so this stays small.
const ACTIVE_KEY = "nexus_active_interview";

export function saveActiveInterview(meta) {
  if (typeof window === "undefined" || !meta?.sessionId) return;
  localStorage.setItem(ACTIVE_KEY, JSON.stringify(meta));
}

export function loadActiveInterview() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ACTIVE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.sessionId ? parsed : null;
  } catch {
    return null;
  }
}

export function clearActiveInterview() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACTIVE_KEY);
}
