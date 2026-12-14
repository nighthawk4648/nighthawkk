import { useAuth } from "@/contexts/AuthContext";
import { useHydrated } from "@/hooks/useHydrated";
import { membershipKind, polarProblem } from "@/utils/membership";

// Who is looking at this model and what they may download; nobody counts as signed in until hydration, so the server HTML matches
export function useAssetAccess(asset) {
  const { user, loading: authLoading, signOut, openAuth } = useAuth();
  const hydrated = useHydrated();

  const isAuthenticated = hydrated && !!user;
  const isPatron = isAuthenticated && !!user.isPro;
  const isBlocked = isAuthenticated && membershipKind(user) === "blocked";
  // Paying for an ad-free-only tier (Early Access): no ads, but PRO models need a higher tier
  const isAdFreeOnly = isAuthenticated && membershipKind(user) === "adfree";
  // Bought through Patreon: the upgrade happens there. Everyone else picks a plan on our Pricing page.
  const upgradesOnPatreon = isAdFreeOnly && user.proSource === "patreon";
  const paymentProblem = isAuthenticated && polarProblem(user);
  // Signed-out visitor who used up the free download(s): the modal asks for a sign-in, no PRO pitch
  const freeLimit = !isAuthenticated && asset?.access_type !== "paid";

  return {
    user,
    authLoading,
    signOut,
    openAuth,
    isAuthenticated,
    isPatron,
    isBlocked,
    isAdFreeOnly,
    upgradesOnPatreon,
    paymentProblem,
    freeLimit,
  };
}
