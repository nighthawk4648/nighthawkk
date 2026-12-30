"use client";

import { useEffect, useRef } from "react";
import { sendEvent } from "@/utils/siteEvents";

// The refs keep React's development double-run from counting twice
export function ReportNotFound() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    sendEvent({ type: "not_found", path: window.location.pathname });
  }, []);
  return null;
}

// Used by global-error too, so it must not depend on any context
export function useReportError(error) {
  const sent = useRef(null);
  useEffect(() => {
    if (sent.current === error) return;
    sent.current = error;
    const message = String(error?.message || error).slice(0, 1000);
    sendEvent({ type: "error", message, path: window.location.pathname });
  }, [error]);
}
