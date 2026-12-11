export const READY_SCORE = 7;
const LOW_SCORE = 5;
const QUIET_DAYS = 7;

export const isReady = (p) => p.avg != null && p.avg >= READY_SCORE;

/** Why a student needs attention, or "" if they don't. */
export function helpReason(p, now) {
  if (!p.interviews) return "No interviews yet";
  if (p.avg != null && p.avg < LOW_SCORE) return `Low average: ${p.avg}/10`;
  if (isReady(p)) return "";
  const days = Math.floor((now - new Date(p.lastActiveAt).getTime()) / 86400000);
  return days >= QUIET_DAYS ? `No activity for ${days} days` : "";
}

function cell(value) {
  let text = String(value ?? "");
  // Stop spreadsheet apps from running a name or email as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function studentsCsv(students, now) {
  const rows = students.map((p) => [
    p.name,
    p.email,
    p.interviews,
    p.avg ?? "",
    p.lastActiveAt ? new Date(p.lastActiveAt).toISOString().slice(0, 10) : "",
    isReady(p) ? "Placement ready" : helpReason(p, now) ? "Needs help" : "Practising",
    helpReason(p, now),
  ]);
  const header = ["Name", "Email", "Interviews", "Average score", "Last active", "Status", "Note"];
  return [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}
