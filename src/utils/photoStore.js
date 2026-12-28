// The photo chosen for search, kept here so it survives page changes
import { useSyncExternalStore } from "react";
import { isAcceptedPhoto } from "./photoSearch.js";

export const PHOTO_PATH = "/search-by-photo";

let current = null;
let count = 0;
const listeners = new Set();

// The search page also writes `area`, `answers`, `asked` (requests sent) and the photo's size on this object (mutable on purpose),
// so Back from a model shows them again without a new search
export function setPhoto(file) {
  const check = isAcceptedPhoto(file);
  const n = ++count;
  current = check.ok ? { n, file, area: null, answers: new Map(), asked: new Map() } : { n, refused: check.reason };
  listeners.forEach((notify) => notify());
}

export const getPhoto = () => current;

const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export const usePhoto = () => useSyncExternalStore(subscribe, getPhoto, () => null);
