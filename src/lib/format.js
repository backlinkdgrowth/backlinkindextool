export const MAX_CREDITS = 10000000; // the admin can give any number of credits; they never reset

export function clampCredits(n) {
  n = parseInt(n, 10);
  if (isNaN(n)) n = 0;
  return Math.max(0, Math.min(MAX_CREDITS, n));
}

export const num = n => Number(n).toLocaleString("en-IN");
export const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
export const hasValue = v => v !== null && v !== undefined && v !== "";

export function fmt(ts) {
  if (!ts) return "-";
  return new Date(Number(ts)).toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
