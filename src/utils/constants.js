// Downloads counted before the backend counter existed; added to the live count
export const EXTENSION_DOWNLOAD_BASELINE = 39350;

// Homepage totals from 2022 to 19 Dec 2026, given by the owner; the backend's newer counts are added to these.
// `models` and `extension` are what the live counters showed that day, already part of `downloads`.
export const START_NUMBERS = { members: 84625, paidMembers: 627, downloads: 183910, counted: { models: 2320, extension: 1074 } };

// The extension offered for download; the file lives in public/assets/rbz/
export const EXTENSION_VERSION = "1.8.5";
export const EXTENSION_FILE = `sketchshaper-${EXTENSION_VERSION}.rbz`;
