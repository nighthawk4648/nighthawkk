// The Team tab, from what GET /team answers: { seats, members: [{ id, email, status, changeableAt }] }.
// The owner takes one of the seats and is not in `members`.
import { dayText } from "./membership.js";

export const placesUsed = (team) => team.members.length + 1;
export const freePlaces = (team) => Math.max(0, team.seats - placesUsed(team));

// What one teammate's row offers. Someone who joined stays until changeableAt; null means any time.
export function rowActions(member, now = Date.now()) {
  if (member.status === "waiting") return { resend: true, remove: true, lockedUntil: "" };
  const locked = Boolean(member.changeableAt) && new Date(member.changeableAt).getTime() > now;
  return { resend: false, remove: !locked, lockedUntil: locked ? dayText(member.changeableAt) : "" };
}

// Checked before the confirm box opens (the server checks again)
export function emailProblem(value) {
  const email = value.trim();
  if (!email) return "Enter your teammate's email.";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Enter a valid email address.";
}
