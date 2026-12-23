import { PLANS, planName } from "./pricing.js";

// No ads for every paying member: PRO, or an ad-free-only tier such as Early Access.
// An older server sends no adFree yet; then PRO decides, as before.
export const isAdFree = (user) => Boolean(user && (user.adFree ?? user.isPro));

// What kind of access a signed-in visitor has, from the fields /api/auth/me returns: "blocked" (an admin paused PRO),
// "manual" (PRO set by hand), "polar" (PRO bought on our Pricing page), "team" (PRO from someone's Studio team),
// "member" (PRO from anywhere else),
// "adfree" (paying tier without PRO models) or "free"
export function membershipKind(user) {
  if (!user) return "free";
  if (user.proSource === "blocked") return "blocked";
  if (user.isPro && user.proSource === "manual") return "manual";
  if (user.isPro && user.proSource === "polar") return "polar";
  if (user.isPro && user.proSource === "team") return "team";
  if (user.isPro) return "member";
  if (isAdFree(user)) return "adfree";
  return "free";
}

// The badge next to the name: the highest plan from any source (Polar or set by hand).
// An older server sends no plan; then PRO / ad-free decide, as before.
const BADGES = { sponsor: "PRO", pro: "PRO", early_access: "AD-FREE" };
export function planBadge(user) {
  if (!user || user.proSource === "blocked") return null;
  if (user.plan !== undefined) return BADGES[user.plan] || null;
  return user.isPro ? "PRO" : isAdFree(user) ? "AD-FREE" : null;
}

// "20 Nov 2027", or "" when the date is missing or not a date
export function dayText(value) {
  const date = new Date(value || NaN); // new Date(null) would be 1970
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// "until 17 Dec 2026", or "no end date" for PRO that never ends
export const proUntilText = (user) => {
  const day = dayText(user?.proUntil);
  return day ? `until ${day}` : "no end date";
};

// A plan bought on our Pricing page that still counts (Polar keeps a cancelled one "active" until its paid period ends)
export const hasLivePolar = (user) => ["active", "trialing"].includes(user?.polar?.status);

// A payment on our Pricing page failed: access stops until the card is fixed in Manage billing
export const polarProblem = (user) => ["past_due", "unpaid"].includes(user?.polar?.status);

// "Sketch shaper PRO · yearly · renews 17 Dec 2026", or "... · ends 17 Dec 2026" once cancelled
export function polarText(polar) {
  if (!polar) return "";
  const day = dayText(polar.renewsAt);
  const when = day ? ` · ${polar.cancelsAtPeriodEnd ? "ends" : "renews"} ${day}` : "";
  return `${planName(polar.plan)} · ${polar.period}${when}`;
}

// The status chip on the account page: what is wrong or right with the plan, or null for a free visitor
export function accountStatus(user) {
  if (membershipKind(user) === "blocked") return { label: "Paused", tone: "danger" };
  if (polarProblem(user)) return { label: "Payment problem", tone: "danger" };
  if (hasLivePolar(user) && user.polar.cancelsAtPeriodEnd) return { label: "Cancelled", tone: "warn" };
  if (user?.plan) return { label: "Active", tone: "ok" };
  return null;
}

// "Rafi Ahmed's team" for a teammate; the owner may have no name
export const teamName = (user) => (user?.team?.ownerName ? `${user.team.ownerName}'s team` : "your Studio team");

// The label / value pairs under the plan name on the account page
export function membershipFacts(user) {
  if (!user) return [];
  const { polar } = user;
  const billing = polar?.period ? { label: "Billing", value: polar.period[0].toUpperCase() + polar.period.slice(1) } : null;
  const card = { label: "Paid via", value: "Card (Polar)" };
  if (hasLivePolar(user)) {
    const day = dayText(polar.renewsAt);
    return [billing, day && { label: polar.cancelsAtPeriodEnd ? "Access until" : "Renews on", value: day }, card].filter(Boolean);
  }
  if (user.proSource === "team") {
    const name = teamName(user);
    return [{ label: "Given by", value: name[0].toUpperCase() + name.slice(1) }];
  }
  if (user.proSource === "manual") {
    return [{ label: "Access until", value: dayText(user.proUntil) || "No end date" }, { label: "Granted by", value: "Sketch shaper team" }];
  }
  return polarProblem(user) ? [billing, card].filter(Boolean) : [];
}

const FREE_LIST = ["Free models and textures", "The SketchUp extension", "Image search"];
const TEAMMATE_LIST = ["Full access to all PRO models", "PRO models in the SketchUp extension", "Unlimited image search", "Ad-free browsing"];

// "What you have" on the account page; empty while PRO is paused
export function includedList(user) {
  if (!user || membershipKind(user) === "blocked") return [];
  // A teammate has Studio's PRO but not its five places
  if (user.team?.role === "member" && user.plan === "sponsor") return TEAMMATE_LIST;
  return PLANS.find((p) => p.id === user.plan)?.features || FREE_LIST;
}

// The account page sections; #hash picks one, anything else (or one this user lacks) is the Overview
export const accountTabs = (user) => ["overview", ...(user?.team?.role === "owner" ? ["team"] : []), "profile", "security"];
export const accountTab = (hash, user) => (accountTabs(user).includes(hash) ? hash : "overview");
