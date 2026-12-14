import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False on the server and during hydration, true after: browser-only values (the URL, the saved login) can then be read without a hydration mismatch
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
