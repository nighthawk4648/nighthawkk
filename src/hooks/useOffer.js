import useSWR from "swr";
import { fetcher, once, url } from "@/hooks/useLiveNumbers";

export const OFFER_URL = url("polar/offer");

// Is the 50% off sale on? The server decides, because it also applies the discount. Pages are built with its saved
// answer (Providers.jsx), shown until the fresh one arrives; no answer means no sale.
export function useOffer() {
  const { data } = useSWR(OFFER_URL, fetcher, once);
  return data?.data?.active === true;
}
