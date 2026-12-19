import { EXTENSION_DOWNLOAD_BASELINE, START_NUMBERS as START } from "./constants.js";

const count = (n) => (Number.isFinite(Number(n)) ? Math.max(0, Number(n)) : 0);
// Counted since the start day. Never below 0: a deleted model takes its downloads with it
const since = (now, then) => Math.max(0, count(now) - then);

// Start totals plus what came after; with the backend down the start totals still show
export function siteNumbers({ extensionCount, stats }) {
  const newDownloads = since(stats?.modelDownloads, START.counted.models) + since(extensionCount, START.counted.extension);
  return [
    { key: "extension", value: EXTENSION_DOWNLOAD_BASELINE + count(extensionCount), label: "SketchUp extension downloads" },
    { key: "members", value: START.members + count(stats?.newMembers), label: "registered members" },
    { key: "paid", value: START.paidMembers + count(stats?.newPaidMembers), label: "paid members" },
    { key: "total", value: START.downloads + newDownloads, label: "total downloaded" },
  ];
}
