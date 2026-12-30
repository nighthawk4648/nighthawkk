import useSWR, { mutate } from "swr";
import { siteNumbers } from "@/utils/siteNumbers";
import { sendAction } from "@/utils/visits";

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
export const url = (path) => (API_BASE_URL ? `${API_BASE_URL}/${path}` : null);
const COUNT_URL = url("extension-downloads/MyExtension");
const STATS_URL = url("site-stats");

// An error answer throws, so the saved numbers stay on screen
export const fetcher = async (address) => {
  const res = await fetch(address);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

// Asked once per page visit; after that the numbers stay still until a refresh
export const once = { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false };

// The homepage numbers, fresh from the server. `extension` and `stats` are the page's saved answers, shown until then
export function useLiveNumbers({ extension, stats }) {
  const { data: count } = useSWR(COUNT_URL, fetcher, { ...once, fallbackData: extension ?? undefined });
  const { data: totals } = useSWR(STATS_URL, fetcher, { ...once, fallbackData: stats ?? undefined });
  return siteNumbers({ extensionCount: count?.data?.count, stats: totals?.data });
}

// Counts one extension download on the server, and adds it on this visitor's screen right away
export function countExtensionDownload() {
  sendAction("download");
  if (!API_BASE_URL) return;
  const show = (next) => mutate(COUNT_URL, next, { revalidate: false });
  show((now) => now?.data && { ...now, data: { ...now.data, count: now.data.count + 1 } });
  fetch(url("extension-downloads/increment"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ extensionName: "MyExtension" }),
    keepalive: true,
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((saved) => {
      if (saved?.data?.count != null) show((now) => ({ data: { count: Math.max(now?.data?.count ?? 0, saved.data.count) } }));
    })
    .catch((err) => console.error("Extension counter error:", err));
}
