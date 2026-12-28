"use client";

import { useEffect, useRef, useState } from "react";
import { WHOLE, dragBox, finishBox } from "@/utils/photoSearch";

const MIN_PX = 64; // smallest box side on screen
const DRAG_PX = 5; // less movement than this is a click
const ARROWS = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] };
const CORNERS = [
  ["left-0 top-0", "M2 26V18A16 16 0 0 1 18 2H26"],
  ["right-0 top-0", "M4 2H12A16 16 0 0 1 28 18V26"],
  ["left-0 bottom-0", "M2 4V12A16 16 0 0 0 18 28H26"],
  ["right-0 bottom-0", "M28 4V12A16 16 0 0 1 12 28H4"],
];
// Hit areas. The corners come last, so they lie over the sides
const HANDLES = {
  n: "inset-x-5 -top-3 h-6 cursor-ns-resize",
  s: "inset-x-5 -bottom-3 h-6 cursor-ns-resize",
  w: "inset-y-5 -left-3 w-6 cursor-ew-resize",
  e: "inset-y-5 -right-3 w-6 cursor-ew-resize",
  nw: "w-10 h-10 -left-5 -top-5 cursor-nwse-resize",
  ne: "w-10 h-10 -right-5 -top-5 cursor-nesw-resize",
  sw: "w-10 h-10 -left-5 -bottom-5 cursor-nesw-resize",
  se: "w-10 h-10 -right-5 -bottom-5 cursor-nwse-resize",
};

// `m` is the box's motion, kept outside React: cur is where it is drawn, to is where it should be
function paint(m) {
  const { cur, size } = m;
  for (const el of [m.hole, m.box]) {
    el.style.transform = `translate3d(${cur.x * size.w}px,${cur.y * size.h}px,0)`;
    el.style.width = `${cur.w * size.w}px`;
    el.style.height = `${cur.h * size.h}px`;
  }
}

// Glides there: almost glued to the finger while dragging, a soft settle after
function glide(m) {
  if (m.frame) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = performance.now();
  const step = (now) => {
    const k = still ? 1 : 1 - Math.exp(-Math.min(Math.max(now - last, 0), 40) / (m.drag ? 22 : 75));
    last = now;
    let far = 0;
    const next = {};
    for (const f of ["x", "y", "w", "h"]) {
      const d = m.to[f] - m.cur[f];
      next[f] = m.cur[f] + d * k;
      far = Math.max(far, Math.abs(d));
    }
    const there = far < 0.0006;
    m.cur = there ? { ...m.to } : next;
    paint(m);
    m.frame = there ? 0 : requestAnimationFrame(step);
  };
  m.frame = requestAnimationFrame(step);
}

const pointAt = (e, rect) => ({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height });

// The photo with its search box. width and height are the photo's natural size; onArea gets the box once it is let go
export default function PhotoLens({ src, width, height, area, busy, onDragStart, onArea }) {
  const stageRef = useRef(null);
  const holeRef = useRef(null);
  const boxRef = useRef(null);
  const motion = useRef(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const m = (motion.current ??= { cur: { ...(area || WHOLE) }, to: area || WHOLE, size: { w: 0, h: 0 }, frame: 0, drag: null });
    m.hole = holeRef.current;
    m.box = boxRef.current;
    const observer = new ResizeObserver(([entry]) => {
      m.size = { w: entry.contentRect.width, h: entry.contentRect.height };
      paint(m);
    });
    observer.observe(stageRef.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(m.frame);
      m.frame = 0;
    };
    // `area` is only the starting box here; the next effect follows it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    motion.current.to = area || WHOLE;
    glide(motion.current);
  }, [area]);

  const endDrag = () => {
    const drag = motion.current.drag;
    motion.current.drag = null;
    stageRef.current.style.cursor = "";
    setDragging(false);
    return drag;
  };

  // Drag inside the box to move it, a corner or side to resize it, anywhere else to draw a new one
  const onPointerDown = (e) => {
    const m = motion.current;
    if (e.button !== 0 || !e.isPrimary || m.drag) return;
    const handle = e.target.closest("[data-h]")?.dataset.h;
    const rect = stageRef.current.getBoundingClientRect();
    m.drag = {
      id: e.pointerId,
      mode: handle || (area && boxRef.current.contains(e.target) ? "move" : "new"),
      rect,
      from: pointAt(e, rect),
      px: [e.clientX, e.clientY],
      start: area || WHOLE,
      before: area,
      min: { w: Math.min(1, MIN_PX / rect.width), h: Math.min(1, MIN_PX / rect.height) },
    };
    stageRef.current.setPointerCapture(e.pointerId);
    // Keeps the handle's cursor while the pointer is captured
    stageRef.current.style.cursor = getComputedStyle(e.target).cursor;
  };

  const onPointerMove = (e) => {
    const m = motion.current;
    const drag = m.drag;
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.px[0], e.clientY - drag.px[1]) < DRAG_PX) return;
      drag.moved = true;
      setDragging(true);
      onDragStart();
      if (drag.mode === "new") m.cur = { ...dragBox("new", WHOLE, drag.from, drag.from, drag.min) };
    }
    drag.area = dragBox(drag.mode, drag.start, drag.from, pointAt(e, drag.rect), drag.min);
    m.to = drag.area;
    glide(m);
  };

  const onPointerUp = (e) => {
    if (e.pointerId !== motion.current.drag?.id) return;
    const drag = endDrag();
    if (!drag.moved) return;
    const next = finishBox(drag.area, drag.min);
    motion.current.to = next || WHOLE;
    glide(motion.current);
    onArea(next);
  };

  const onPointerCancel = (e) => {
    if (e.pointerId !== motion.current.drag?.id) return;
    const drag = endDrag();
    if (!drag.moved) return;
    motion.current.to = drag.before || WHOLE;
    glide(motion.current);
    onArea(drag.before);
  };

  // Arrows move the box, Shift and arrows resize it
  const onKeyDown = (e) => {
    const step = ARROWS[e.key];
    // Alt+Left is the browser's Back
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const from = area || WHOLE;
    const centre = { x: 0.5, y: 0.5 };
    const next = dragBox(e.shiftKey ? "se" : "move", from, centre, { x: 0.5 + step[0], y: 0.5 + step[1] }, { w: 0.1, h: 0.1 });
    // A press that changes nothing must not start a search
    if (["x", "y", "w", "h"].every((f) => Math.abs(next[f] - from[f]) < 0.001)) return;
    onArea(next.w > 0.999 && next.h > 0.999 ? null : next);
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      // A set width (not larger than the photo or the screen) reserves the space before the picture loads
      style={{ "--w": `${width}px`, "--r": width / height }}
      className={`relative w-[min(100%,var(--w),calc(44vh*var(--r)))] lg:w-[min(100%,var(--w),calc((100vh-326px)*var(--r)))] touch-none select-none cursor-crosshair ${dragging ? "lens-dragging" : ""}`}
    >
      {/* Plain img: it is the visitor's own file, an object URL */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src || undefined} width={width} height={height} alt="Your photo" draggable={false} className="block w-full h-auto lens-curve" />
      <div className="absolute inset-0 overflow-hidden lens-curve pointer-events-none">
        <div
          ref={holeRef}
          className={`lens-hole lens-curve absolute left-0 top-0 transition-opacity duration-[250ms] motion-reduce:transition-none will-change-[transform,width,height] ${area || dragging ? "opacity-100" : "opacity-0"}`}
        />
      </div>
      <div
        ref={boxRef}
        tabIndex={0}
        role="group"
        aria-label="Search area. Arrow keys move it, Shift and arrow keys resize it."
        onKeyDown={onKeyDown}
        className={`group lens-curve absolute left-0 top-0 will-change-[transform,width,height] focus:outline-none focus-visible:outline-none ${area ? "cursor-move" : ""}`}
      >
        <div className={`absolute inset-0 overflow-hidden lens-curve pointer-events-none transition-opacity duration-[250ms] motion-reduce:transition-none ${busy ? "opacity-100" : "opacity-0"}`}>
          <i className="lens-shine absolute inset-0" />
        </div>
        {CORNERS.map(([position, d]) => (
          <svg
            key={position}
            viewBox="0 0 30 30"
            aria-hidden="true"
            className={`absolute w-[30px] h-[30px] overflow-visible fill-none stroke-white group-focus-visible:stroke-action drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-[stroke-width] duration-[180ms] ease-out motion-reduce:transition-none pointer-events-none ${dragging ? "stroke-[6]" : "stroke-[4.5]"} ${position}`}
          >
            <path d={d} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ))}
        {Object.entries(HANDLES).map(([handle, className]) => (
          <div key={handle} data-h={handle} className={`absolute ${className}`} />
        ))}
      </div>
    </div>
  );
}
