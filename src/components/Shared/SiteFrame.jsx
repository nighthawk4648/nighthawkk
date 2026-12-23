"use client";

import { usePathname } from "next/navigation";

// /login and /signup are full pages of their own
const BARE_PATHS = ["/login", "/signup"];

// The site's header or footer, left out on those paths
export default function SiteFrame({ children }) {
  return BARE_PATHS.includes(usePathname()) ? null : children;
}
