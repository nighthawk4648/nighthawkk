"use client";

import { useState } from "react";
import { FiPause, FiPlay } from "react-icons/fi";

// The moving row and its stop button; the cards are drawn on the server
export default function MovingRow({ seconds, children }) {
  const [stopped, setStopped] = useState(false);
  const Icon = stopped ? FiPlay : FiPause;

  return (
    <>
      <div
        className={`sup-view ${stopped ? "sup-stopped" : ""}`}
        // The browser scrolls the row to a focused logo: scroll back when the focus leaves
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && (e.currentTarget.scrollLeft = 0)}
      >
        <div className="sup-track" style={{ animationDuration: `${seconds}s` }}>
          {children}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setStopped(!stopped)}
        aria-label={`${stopped ? "Start" : "Stop"} the moving logos`}
        className="absolute right-4 bottom-2 sm:bottom-8 md:right-[max(0.5in,calc(50%-592px))] flex h-9 w-9 items-center justify-center rounded-full border border-line bg-glass text-fg-secondary hover:text-fg cursor-pointer motion-reduce:hidden"
      >
        <Icon size={14} aria-hidden="true" />
      </button>
    </>
  );
}
