"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getStore } from "@/utils/freeDownloads";
import { sendEvent } from "@/utils/siteEvents";
import { arrivalSource } from "@/utils/visitSource";
import { endWatcher, isOutsideLink, sendAction, startVisits } from "@/utils/visits";

const hostOf = (address) => {
  try {
    return new URL(address).hostname;
  } catch {
    return null;
  }
};

const count = () =>
  startVisits({
    storage: getStore(),
    isVisible: () => document.visibilityState === "visible",
    send: sendEvent,
    source: arrivalSource(window.location.href, document.referrer),
  });

// Our own visitor count (see utils/visits.js). Draws nothing; everything starts after the page is interactive.
export default function CountVisit() {
  const pathname = usePathname();

  useEffect(() => {
    count().open(pathname);
  }, [pathname]);

  useEffect(() => {
    const visits = count();
    const ownHosts = [
      "sketchshaper.com",
      window.location.hostname,
      hostOf(process.env.NEXT_PUBLIC_BACKEND_BASE_URL),
      hostOf(process.env.NEXT_PUBLIC_BACKEND_BASE_URL_FOR_IMAGE),
    ].filter(Boolean);
    const onClick = (e) => {
      if (e.type === "auxclick" && e.button !== 1) return; // the right button does not open the link
      const link = e.target.closest?.("a[href]");
      if (link && isOutsideLink(link.href, ownHosts)) sendAction("outbound");
    };
    const onShow = (e) => {
      if (e.persisted) visits.restored();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    document.addEventListener("visibilitychange", visits.visibility);
    window.addEventListener("pagehide", visits.pause);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
      document.removeEventListener("visibilitychange", visits.visibility);
      window.removeEventListener("pagehide", visits.pause);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  // The footer starts where the page content ends; /login and /signup have none
  useEffect(() => {
    const end = document.querySelector("body > footer");
    if (!end) return;
    const observer = new IntersectionObserver(endWatcher(() => sendAction("read_end")));
    observer.observe(end);
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
