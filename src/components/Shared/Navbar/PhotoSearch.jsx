"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { fitSize, selectionBox, toImageRect, groupMatches, needsSignIn, SIGN_IN_TO_SEARCH } from "@/utils/photoSearch";
import { searchImage } from "@/utils/authApi";

const SEARCH_FAILED = "Photo search failed. Please try again.";
const imageShadow = "drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]";

function Tile({ match, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(match.href)}
      className="group text-left rounded-tile focus-visible:ring-2 focus-visible:ring-action focus-visible:outline-none cursor-pointer"
    >
      <div className="aspect-square relative rounded-tile overflow-hidden bg-canvas/40 border border-hairline group-hover:border-hairline-strong transition-colors">
        {match.cover ? (
          <Image
            src={getOriginalImageUrl(match.cover)}
            alt={match.name}
            fill
            sizes="(max-width: 640px) 45vw, 200px"
            className={`object-contain p-2 ${imageShadow}`}
          />
        ) : match.thumbnail ? (
          // Plain img: Poly Haven textures load straight from their CDN, past our image optimizer
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={match.thumbnail}
            alt={match.name}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-contain p-2 ${imageShadow}`}
          />
        ) : null}
        {match.source && (
          <span className="absolute top-2 left-2 rounded-tag bg-tint-2 px-1.5 py-0.5 text-[11px] text-fg">
            {match.source}
          </span>
        )}
      </div>
      <div className="mt-1.5 px-0.5">
        <div className="text-xs font-medium text-fg truncate group-hover:text-action">{match.name}</div>
        <div className="text-xs text-fg-secondary truncate">{match.subCategoryName}</div>
      </div>
    </button>
  );
}

function Section({ title, note, matches, onSelect }) {
  if (matches.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-medium text-fg mb-2">
        {title} ({matches.length})
        {note && <span className="ml-2 text-xs font-normal text-fg-secondary">{note}</span>}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {matches.map((m) => (
          <Tile key={m.id} match={m} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}

const pct = (v, total) => `${(v / total) * 100}%`;

// `file` is a photo to search; `message` replaces it with an error (a file we refused before opening it).
// `signIn` makes that error a sign-in prompt
export default function PhotoSearch({ file, message: refused, signIn, onBack, onClose, onPick, onSelect, onSignIn }) {
  const [photo, setPhoto] = useState(null); // { bitmap, url }
  const [area, setArea] = useState(null); // natural pixels { x, y, w, h }, null = whole photo
  const [status, setStatus] = useState("loading"); // loading | done | error
  const [matches, setMatches] = useState([]);
  const [notInCatalog, setNotInCatalog] = useState(null); // plural name of what the photo shows but we don't sell
  const [message, setMessage] = useState("");
  const [signInNeeded, setSignInNeeded] = useState(false);
  const [stressHint, setStressHint] = useState(false);
  const abortRef = useRef(null);
  const dragStart = useRef(null);

  // A newer search cancels the older one, so an old answer never overwrites a newer one
  const search = useCallback(async (bitmap, rect) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setNotInCatalog(null);
    try {
      const src = rect || { x: 0, y: 0, w: bitmap.width, h: bitmap.height };
      const size = fitSize(src.w, src.h);
      const canvas = document.createElement("canvas");
      canvas.width = size.width;
      canvas.height = size.height;
      const ctx = canvas.getContext("2d");
      // White first, so a transparent PNG does not turn black
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, src.x, src.y, src.w, src.h, 0, 0, size.width, size.height);
      // PNG on purpose: JPEG compression changes the matches
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("The photo could not be prepared");
      const res = await searchImage(blob, { area: Boolean(rect), signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!res.ok) {
        setSignInNeeded(needsSignIn(res.status));
        setMessage(res.message || SEARCH_FAILED);
        setStatus("error");
        return;
      }
      setSignInNeeded(false);
      setMatches(res.data.result);
      setNotInCatalog(res.data.notInCatalog ?? null);
      setStatus("done");
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error("Photo search error:", err.message);
      setMessage(SEARCH_FAILED);
      setStatus("error");
    }
  }, []);

  // One bitmap per chosen photo; closed and revoked when replaced or when the popup closes
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    let bitmap;
    const url = URL.createObjectURL(file);
    // Older browsers reject the orientation option; they then open the file as it is
    createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file)).then(
      (bm) => {
        if (cancelled) return bm.close();
        bitmap = bm;
        setPhoto({ bitmap: bm, url });
        search(bm, null);
      },
      () => {
        if (cancelled) return;
        setMessage("This photo couldn't be opened. Choose a JPEG, PNG or WebP photo.");
        setStatus("error");
      },
    );
    return () => {
      cancelled = true;
      abortRef.current?.abort();
      bitmap?.close();
      URL.revokeObjectURL(url);
    };
  }, [file, search]);

  const pointAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  // Returns the box in natural pixels, or null while the drag is still too small
  const boxAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const displayed = { width: r.width, height: r.height };
    const box = selectionBox(dragStart.current, pointAt(e), displayed);
    if (!box) return null;
    const rect = toImageRect(box, displayed, photo.bitmap);
    setArea(rect);
    return rect;
  };

  const layerHandlers = {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStart.current = pointAt(e);
    },
    onPointerMove: (e) => {
      if (dragStart.current) boxAt(e);
    },
    onPointerUp: (e) => {
      if (!dragStart.current) return;
      const rect = boxAt(e);
      dragStart.current = null;
      if (rect) search(photo.bitmap, rect);
    },
    onPointerCancel: () => {
      dragStart.current = null;
    },
  };

  const wholePhoto = () => {
    setArea(null);
    search(photo.bitmap, null);
  };

  // No photo column for a refused file or one the browser could not open
  const showPhoto = !refused && (photo || status !== "error");
  const mustSignIn = signIn || signInNeeded;
  const error = mustSignIn ? SIGN_IN_TO_SEARCH : refused || (status === "error" ? message : "");
  const { close, related } = groupMatches(matches);
  const nw = photo?.bitmap.width;
  const nh = photo?.bitmap.height;
  // The searched area in % of the displayed photo; the whole photo when no box exists
  const areaStyle = area
    ? { left: pct(area.x, nw), top: pct(area.y, nh), width: pct(area.w, nw), height: pct(area.h, nh) }
    : { inset: 0 };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-fg-secondary hover:text-fg transition-colors cursor-pointer"
        >
          &larr; Back to text search
        </button>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-mono text-fg-secondary bg-tint-2 px-2 py-0.5 rounded-tag border border-hairline hover:text-fg hover:border-line-strong transition-colors cursor-pointer"
        >
          ESC
        </button>
      </div>

      <div className="grid md:grid-cols-[2fr_3fr] gap-5">
        {showPhoto && (
          <div>
            <div className="rounded-tile bg-canvas/40 border border-hairline p-2 flex justify-center">
              {photo ? (
                <div className="relative w-fit max-w-full">
                  {/* Plain img: it is the visitor's own file, an object URL */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt="Your photo"
                    draggable={false}
                    className="block max-h-[40vh] sm:max-h-[420px] w-auto max-w-full object-contain"
                  />
                  <div {...layerHandlers} className="absolute inset-0 touch-none cursor-crosshair select-none">
                    {area && (
                      <>
                        <div
                          className="absolute inset-0 bg-canvas/60 pointer-events-none"
                          style={{
                            clipPath: `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${pct(area.x, nw)} ${pct(area.y, nh)}, ${pct(area.x, nw)} ${pct(area.y + area.h, nh)}, ${pct(area.x + area.w, nw)} ${pct(area.y + area.h, nh)}, ${pct(area.x + area.w, nw)} ${pct(area.y, nh)}, ${pct(area.x, nw)} ${pct(area.y, nh)})`,
                          }}
                        />
                        <div className="absolute border-2 border-action pointer-events-none" style={areaStyle}>
                          {["-top-2 -left-2", "-top-2 -right-2", "-bottom-2 -left-2", "-bottom-2 -right-2"].map((pos) => (
                            <span key={pos} className={`absolute w-3 h-3 rounded-full bg-action ${pos}`} />
                          ))}
                        </div>
                      </>
                    )}
                    {status === "loading" && (
                      <div className="absolute overflow-hidden pointer-events-none flex items-center justify-center" style={areaStyle}>
                        <div className="absolute inset-x-0 h-0.5 bg-action animate-photo-sweep motion-reduce:hidden" />
                        <div className="hidden motion-reduce:block w-4 h-4 border-2 border-action border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-40" />
              )}
            </div>
            <div className="mt-3 space-y-2">
              <p className={`text-xs ${stressHint ? "text-action font-medium" : "text-fg-secondary"}`}>
                Drag on the photo to search one item
              </p>
              <div className="flex gap-2">
                {area && (
                  <button
                    type="button"
                    onClick={wholePhoto}
                    className="text-xs text-fg bg-tint-2 px-3 py-1.5 rounded-control border border-hairline hover:border-line-strong transition-colors cursor-pointer"
                  >
                    Whole photo
                  </button>
                )}
                <button
                  type="button"
                  onClick={onPick}
                  className="text-xs text-fg bg-tint-2 px-3 py-1.5 rounded-control border border-hairline hover:border-line-strong transition-colors cursor-pointer"
                >
                  Change photo
                </button>
              </div>
            </div>
          </div>
        )}

        <div className={`space-y-4 md:max-h-[60vh] md:overflow-y-auto pr-1 ${showPhoto ? "" : "md:col-span-2"}`}>
          {error ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-danger">{error}</p>
              <button
                type="button"
                onClick={mustSignIn ? onSignIn : onPick}
                className="text-sm text-fg bg-tint-2 px-4 py-2 rounded-control border border-hairline hover:border-line-strong transition-colors cursor-pointer"
              >
                {mustSignIn ? "Sign in" : "Choose another photo"}
              </button>
            </div>
          ) : status === "loading" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="aspect-square rounded-tile bg-tint-2" />
              ))}
            </div>
          ) : close.length + related.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-fg-secondary">
                {notInCatalog ? `We don't have ${notInCatalog} yet.` : "No close match in our catalogue."}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setStressHint(true)}
                  className="text-sm text-fg bg-tint-2 px-4 py-2 rounded-control border border-hairline hover:border-line-strong transition-colors cursor-pointer"
                >
                  Select one item in the photo
                </button>
                <button
                  type="button"
                  onClick={() => onSelect("/sketchup-3d-models-3")}
                  className="text-sm text-fg bg-tint-2 px-4 py-2 rounded-control border border-hairline hover:border-line-strong transition-colors cursor-pointer"
                >
                  Browse all models
                </button>
              </div>
            </div>
          ) : (
            <>
              {notInCatalog && (
                <p className="text-sm text-fg-secondary">
                  {`We don't have ${notInCatalog} yet. Here are the closest looks we have:`}
                </p>
              )}
              <Section title="Close matches" matches={close} onSelect={onSelect} />
              <Section title="Related" note="Similar kind or look" matches={related} onSelect={onSelect} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
