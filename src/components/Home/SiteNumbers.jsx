"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLiveNumbers } from "@/hooks/useLiveNumbers";

const COUNT_MS = 1100;

// Only the numbers carry colour; the lines are one quiet grey, so the row stays calm
const TONES = {
  extension: { num: "text-action [text-shadow:0_0_36px_rgba(79,219,134,0.3)]", weight: "1.618fr" },
  members: { num: "text-free-text", weight: "1fr" },
  paid: { num: "text-pro", weight: "1fr" },
  total: { num: "text-fg", weight: "1.1fr" },
};

const fmt = (n) => n.toLocaleString("en-US");

// `className` is the space around the section; the default fits the homepage. `compact` is smaller, without the arrow lines
export default function SiteNumbers({ extension, stats, compact = false, className = "px-4 md:px-[0.5in] mt-2 md:-mt-7" }) {
  const cells = useLiveNumbers({ extension, stats });
  const rowRef = useRef(null);
  const [waiting, setWaiting] = useState(false); // lines hidden, numbers at 0, until the row is seen
  const [progress, setProgress] = useState(1); // 0..1, eased

  useEffect(() => {
    if (
      !rowRef.current ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let frame;
    setWaiting(true);
    setProgress(0);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setWaiting(false);
        const start = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - start) / COUNT_MS);
          setProgress(1 - Math.pow(1 - k, 4));
          if (k < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(rowRef.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  // [extension, the others]
  const sizes = compact ? ["text-[34px]", "text-[20px] md:text-[26px]"] : ["text-[46px] md:text-[54px]", "text-[22px] md:text-[34px]"];
  // Three numbers share a row on phones: no room there for lines that look good
  const line = (isFirst) => `${isFirst ? "" : "max-md:hidden"} sn-line relative h-px flex-1 bg-current transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
    waiting ? "scale-x-0" : ""
  }`;
  const bar = `absolute w-px bg-current ${compact ? "top-1 bottom-1" : "top-2.5 md:top-3.5 h-7"}`;
  const rest = Math.max(1, cells.length - 1);

  return (
    <section
      aria-labelledby="site-numbers-title"
      className={`${className} text-fg`}
    >
      <h2
        id="site-numbers-title"
        className={`text-center text-balance ${
          compact
            ? "text-sm md:text-base text-fg-secondary mb-4 md:mb-5"
            : "text-[19px] md:text-2xl font-semibold tracking-tight-h2 leading-tight mb-4 md:mb-7"
        }`}
      >
        People are already designing with Sketch shaper.
      </h2>
      <div
        ref={rowRef}
        style={{
          "--sn-wide": cells.map((c) => TONES[c.key].weight).join(" "),
          "--sn-narrow": `repeat(${rest}, minmax(0, 1fr))`,
        }}
        className="grid gap-y-4 grid-cols-[var(--sn-narrow)] md:grid-cols-[var(--sn-wide)]"
      >
        {cells.map((cell, i) => {
          const tone = TONES[cell.key];
          const isFirst = cell.key === "extension";
          const isLast = i === cells.length - 1;
          const final = fmt(cell.value);
          return (
            <div
              key={cell.key}
              className={`relative text-center ${compact ? "px-2" : "px-3.5"} [color:theme(colors.line.strong)] ${isFirst ? "col-span-full md:col-span-1" : ""}`}
            >
              {/* Bars between the numbers; with the arrow lines they also close both ends */}
              {!isFirst && <span className={`${bar} left-0 ${i === 1 ? "max-md:hidden" : ""}`} aria-hidden="true" />}
              {!compact && isFirst && <span className={`${bar} left-0`} aria-hidden="true" />}
              {!compact && (isLast || isFirst) && (
                <span className={`${bar} right-0 ${isLast ? "max-md:hidden" : "md:hidden"}`} aria-hidden="true" />
              )}
              <div className={`flex items-center justify-center ${compact ? "h-9 md:h-10" : "-mx-2.5 gap-2.5 md:gap-[18px] h-12 md:h-14"}`}>
                {!compact && <span className={line(isFirst)} aria-hidden="true" />}
                <span className={`relative font-semibold leading-none tracking-tight-brand tabular-nums ${sizes[isFirst ? 0 : 1]} ${tone.num}`}>
                  {/* The hidden final value reserves the width so counting never shifts the layout */}
                  <span className="invisible" aria-hidden="true">{final}</span>
                  <span className="absolute inset-0 text-center" aria-hidden="true">
                    {fmt(Math.round(cell.value * progress))}
                  </span>
                  <span className="sr-only">{final}</span>
                </span>
                {!compact && <span className={line(isFirst)} aria-hidden="true" />}
              </div>
              <p className={`leading-[1.3] text-fg-secondary ${compact ? "text-xs md:text-[13px] mt-0.5" : "text-[13px] md:text-[15px] md:mt-1"}`}>
                {cell.label}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
