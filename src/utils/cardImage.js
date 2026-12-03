// The picture a catalog card already downloaded; the model page shows it while its larger copy loads
let kept = null;

export const keepCardImage = (id, src) => {
  kept = src ? { id, src } : null;
};

export const cardImageFor = (id) => (kept?.id === id ? kept.src : null);
