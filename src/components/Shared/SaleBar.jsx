"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useOffer } from "@/hooks/useOffer";
import { isAdFree, polarProblem } from "@/utils/membership";

const bar = "mb-4 flex h-10 items-center justify-center gap-3 border-b border-action-tintLine bg-action-tintBg px-4 text-[13px] text-fg sm:text-sm";

// Thin bar above the menu during the new year sale. Members keep the bar with only the greeting, so the page never jumps.
export default function SaleBar() {
  const { user } = useAuth();
  if (!useOffer()) return null;
  if (isAdFree(user) || polarProblem(user)) return <p className={`${bar} font-semibold text-pro`}>Happy New Year 2027</p>;
  return (
    <Link href="/pricing" className={bar}>
      <span>
        <b className="font-semibold text-pro">New year offer:</b> 50% off every plan
      </span>
      <span className="whitespace-nowrap font-semibold underline underline-offset-4">See plans</span>
    </Link>
  );
}
