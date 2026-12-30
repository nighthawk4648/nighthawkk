"use client";

import { ErrorFallback } from "@/components/Shared/ErrorFallback/ErrorFallback";
import { useReportError } from "@/components/Shared/ReportEvents";

// Catches errors in the root layout itself (e.g. the backend is down and nothing is cached yet)
export default function GlobalError({ error }) {
  useReportError(error);

  return (
    <html lang="en">
      <body>
        <ErrorFallback />
      </body>
    </html>
  );
}
