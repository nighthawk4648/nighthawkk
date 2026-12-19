import { EXTENSION_DOWNLOAD_BASELINE } from "./constants.js";

// A stat the backend did not send (or sent as 0) is left out rather than shown as "0"
const usable = (n) => Number.isFinite(n) && n > 0;

export function siteNumbers({ extensionCount, stats }) {
  const extension = EXTENSION_DOWNLOAD_BASELINE + (Number(extensionCount) || 0);
  const cells = [{ key: "extension", value: extension, label: "SketchUp extension downloads" }];
  if (usable(stats?.members)) cells.push({ key: "members", value: stats.members, label: "registered members" });
  if (usable(stats?.paidMembers)) cells.push({ key: "paid", value: stats.paidMembers, label: "paid members" });
  if (usable(stats?.modelDownloads)) {
    cells.push({ key: "total", value: stats.modelDownloads + extension, label: "total downloaded" });
  }
  return cells;
}
