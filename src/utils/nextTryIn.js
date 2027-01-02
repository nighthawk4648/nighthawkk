// How long to wait before asking the server again after `failures` failures in a row; null = stop asking
const WAITS = [0, 2000, 6000];
export const nextTryIn = (failures) => WAITS[failures] ?? null;
