"use client";

import React, { useEffect, useRef, useState } from "react";

const COUNT_MS = 1100;

// cell = text colour of the lines and bars; num = the number's own size and colour
const TONES = {
  extension: {
    cell: "text-action",
    num: "text-action text-[46px] md:text-[54px] [text-shadow:0_0_36px_rgba(79,219,134,0.35)]",
    weight: "1.618fr",
  },
  members: { cell: "text-free-text", num: "text-[22px] md:text-[34px]", weight: "1fr" },
  paid: { cell: "text-pro", num: "text-[22px] md:text-[34px]", weight: "1fr" },
  // line grey as a plain colour: the token class is banned for text, and this only draws the lines
  total: { cell: "[color:theme(colors.line.control)]", num: "text-fg text-[22px] md:text-[34px]", weight: "1.1fr" },
};

const fmt = (n) => n.toLocaleString("en-US");

// `className` is the space around the section; the default fits the homepage
export default function SiteNumbers({ cells = [], className = "px-4 md:px-[0.5in] mt-2 md:-mt-7 md:-mb-2" }) {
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

  const lineClass = `sn-line relative h-px flex-1 bg-current transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
    waiting ? "scale-x-0" : ""
  }`;
  const bar = "absolute top-2.5 md:top-3.5 h-7 w-px bg-current";
  const rest = Math.max(1, cells.length - 1);

  return (
    <section
      aria-labelledby="site-numbers-title"
      className={`${className} text-fg`}
    >
      <h2
        id="site-numbers-title"
        className="text-[19px] md:text-2xl font-semibold tracking-tight-h2 leading-tight text-center text-balance mb-2 md:mb-3.5"
      >
        People are already designing with Sketch shaper.
      </h2>
      <div
        ref={rowRef}
        style={{
          "--sn-wide": cells.map((c) => TONES[c.key].weight).join(" "),
          "--sn-narrow": `repeat(${rest}, minmax(0, 1fr))`,
        }}
        className="grid gap-y-3.5 grid-cols-[var(--sn-narrow)] md:grid-cols-[var(--sn-wide)]"
      >
        {cells.map((cell, i) => {
          const tone = TONES[cell.key];
          const isFirst = cell.key === "extension";
          const isLast = i === cells.length - 1;
          const final = fmt(cell.value);
          return (
            <div
              key={cell.key}
              className={`relative text-center px-3.5 ${tone.cell} ${isFirst ? "col-span-full md:col-span-1" : ""}`}
            >
              <span className={`${bar} left-0`} aria-hidden="true" />
              {/* The extension cell closes its own row on phones; on desktop only the last cell closes the row */}
              {(isLast || isFirst) && (
                <span className={`${bar} right-0 ${isLast ? "" : "md:hidden"}`} aria-hidden="true" />
              )}
              <div
                className={`flex items-center -mx-2.5 h-12 md:h-14 ${
                  isFirst ? "gap-2.5" : "gap-[7px]"
                } md:gap-[18px]`}
              >
                <span className={lineClass} aria-hidden="true" />
                <span className={`relative font-semibold leading-none tracking-tight-brand tabular-nums ${tone.num}`}>
                  {/* The hidden final value reserves the width so counting never shifts the layout */}
                  <span className="invisible" aria-hidden="true">{final}</span>
                  <span className="absolute inset-0 text-center" aria-hidden="true">
                    {fmt(Math.round(cell.value * progress))}
                  </span>
                  <span className="sr-only">{final}</span>
                </span>
                <span className={lineClass} aria-hidden="true" />
              </div>
              <p className="text-[13px] md:text-[15px] leading-[1.3] md:leading-normal md:mt-0.5 px-0.5 md:px-0 text-fg-secondary">
                {cell.label}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
