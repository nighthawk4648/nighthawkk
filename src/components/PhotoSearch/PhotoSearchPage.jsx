"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiCamera } from "react-icons/fi";
import AssetCard from "@/components/Catalog/AssetCard";
import { useAuth } from "@/contexts/AuthContext";
import { usePhotoPicker } from "@/hooks/usePhotoPicker";
import { searchImage } from "@/utils/authApi";
import { usePhoto } from "@/utils/photoStore";
import { REFUSED, SIGN_IN_TO_SEARCH, areaRect, fitSize, groupMatches, hasFiles, needsSignIn, pastedImage } from "@/utils/photoSearch";
import PhotoLens from "./PhotoLens";

const SEARCH_FAILED = "Photo search failed. Please try again.";
const OPEN_FAILED = "This photo couldn't be opened. Choose a JPEG, PNG or WebP photo.";
const GRID = "grid grid-cols-2 md:grid-cols-3 min-[1700px]:grid-cols-4 gap-3.5 sm:gap-4";
const PILL = "h-9 px-3.5 text-xs text-fg bg-tint-2 hover:bg-tint-3 rounded-full border border-hairline cursor-pointer";
const PICK = "h-11 px-5 rounded-control bg-action hover:bg-action-hover text-canvas text-sm font-semibold cursor-pointer";
const PLAIN = "text-sm text-fg bg-tint-2 px-4 py-2 rounded-control border border-hairline hover:border-line-strong transition-colors cursor-pointer";
const CHOICE = "h-10 text-sm px-4 rounded-control bg-tint-2 border border-hairline hover:border-line-strong";

const scrollToTop = () =>
  window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

// The part of the photo to search, as the file to upload
async function toUpload(bitmap, rect) {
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
  return blob;
}

// One request per area. It is never cancelled and its answer is kept even if the visitor has moved on, because the
// server has already counted it. Only a failed one may be asked again
function askOnce(photo, key, bitmap) {
  if (!photo.asked.has(key)) {
    const rect = key === "whole" ? null : JSON.parse(key);
    const asked = toUpload(bitmap, rect)
      .then((blob) => searchImage(blob, { area: Boolean(rect) }))
      .catch((err) => {
        console.error("Photo search error:", err.message);
        return { ok: false };
      })
      .then((res) => {
        if (res.ok) photo.answers.set(key, res.data);
        else photo.asked.delete(key);
        return res;
      });
    photo.asked.set(key, asked);
  }
  return photo.asked.get(key);
}

function EmptyState({ error, over, onPick }) {
  return (
    <div
      className={`rounded-panel border border-dashed min-h-[46vh] lg:min-h-[56vh] flex flex-col items-center justify-center gap-5 px-6 py-12 text-center transition-colors ${
        over ? "border-action bg-action-tintBg" : "border-line-control bg-surface/30"
      }`}
    >
      <FiCamera className="w-9 h-9 text-action" strokeWidth="1.5" />
      <div>
        <p className="text-lg font-medium">
          <span className="hidden lg:inline">Drop or paste a photo here</span>
          <span className="lg:hidden">Choose a photo</span>
        </p>
        <p className="mt-1 text-sm text-fg-secondary text-balance">We&apos;ll find the models and textures that look closest to it.</p>
      </div>
      <button type="button" onClick={onPick} className={PICK}>
        Choose a photo
      </button>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Section({ title, note, matches }) {
  if (matches.length === 0) return null;
  return (
    <div className="mb-8">
      <h2 className="text-base font-medium mb-3">
        {title} <span className="text-fg-secondary font-normal">({matches.length})</span>
        {note && <span className="ml-2 text-xs font-normal text-fg-secondary">{note}</span>}
      </h2>
      <div className={GRID}>
        {matches.map((m) => (
          <AssetCard key={m.id} asset={m} href={m.href} />
        ))}
      </div>
    </div>
  );
}

function Results({ data, onSelectItem }) {
  const { close, related } = groupMatches(data.result);
  const { notInCatalog } = data;
  if (close.length + related.length === 0) {
    return (
      <div className="py-14 text-center">
        <p className="text-base text-fg">{notInCatalog ? `We don't have ${notInCatalog} yet.` : "No close match in our catalogue."}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onSelectItem} className={`${CHOICE} cursor-pointer`}>
            Select one item in the photo
          </button>
          <Link href="/sketchup-3d-models-3" className={`${CHOICE} inline-flex items-center`}>
            Browse all models
          </Link>
        </div>
      </div>
    );
  }
  return (
    <>
      {notInCatalog && (
        <p className="text-sm text-fg-secondary mb-4">{`We don't have ${notInCatalog} yet. Here are the closest looks we have:`}</p>
      )}
      <Section title="Close matches" matches={close} />
      <Section title="Related" note="Similar kind or look" matches={related} />
    </>
  );
}

// Remounted for each new photo, so nothing of the last one shows while it loads
function PhotoWork({ photo, over, onPick }) {
  const { user, loading: authLoading, openAuth } = useAuth();
  const [url, setUrl] = useState("");
  const [bitmap, setBitmap] = useState(null);
  const [openFailed, setOpenFailed] = useState(false);
  const [area, setArea] = useState(photo.area);
  const [held, setHeld] = useState(false); // the box is being dragged
  const [failure, setFailure] = useState(null); // { key, user, signIn, message }; never stored as an answer
  const [scrolledPast, setScrolledPast] = useState(false);
  const changed = useRef(false);
  const columnRef = useRef(null);
  const cropRef = useRef(null);

  // Answers are kept by the searched pixels, so no area is ever requested twice
  const key = area ? JSON.stringify(areaRect(area, photo.width, photo.height)) : "whole";
  const stored = photo.answers.get(key);
  // The last answer stays, dimmed, while the next one loads
  const [last, setLast] = useState(stored);
  if (stored && stored !== last) setLast(stored);
  // An answer that was here on arrival (Back) does not fade in again
  const [restored] = useState(stored);
  const shown = stored || last;

  // A failure belongs to who was signed in then, so signing in again retries
  const failed = failure && failure.key === key && failure.user === user ? failure : null;
  const blocked = Boolean(failed);
  const mustSignIn = !stored && ((!authLoading && !user) || Boolean(failed?.signIn));
  const error = !stored && failed && !failed.signIn ? failed.message : "";
  const problem = openFailed || mustSignIn || Boolean(error);
  const busy = !stored && !problem && !held;

  // Before paint, so Back finds the picture in place
  useLayoutEffect(() => {
    const next = URL.createObjectURL(photo.file);
    // Sync on purpose: the lens has its picture before the browser restores the scroll
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [photo]);

  useEffect(() => {
    let cancelled = false;
    let made;
    // Older browsers reject the orientation option; they then open the file as it is
    createImageBitmap(photo.file, { imageOrientation: "from-image" })
      .catch(() => createImageBitmap(photo.file))
      .then(
        (bm) => {
          if (cancelled) return bm.close();
          made = bm;
          Object.assign(photo, { width: bm.width, height: bm.height });
          setBitmap(bm);
        },
        () => {
          if (!cancelled) setOpenFailed(true);
        },
      );
    return () => {
      cancelled = true;
      made?.close();
    };
  }, [photo]);

  // Every request counts towards the member's limit, so it waits for the box to rest. A new drag or area cancels the wait
  useEffect(() => {
    if (!bitmap || !user || held || blocked || stored) return;
    let current = true;
    const timer = setTimeout(
      async () => {
        const res = await askOnce(photo, key, bitmap);
        if (!current) return;
        if (res.ok) setLast(res.data);
        else setFailure({ key, user, message: res.message || SEARCH_FAILED, signIn: needsSignIn(res.status) });
      },
      changed.current ? 500 : 0,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [photo, bitmap, user, held, blocked, stored, key]);

  const handleArea = (next) => {
    changed.current = true;
    Object.assign(photo, { area: next });
    setArea(next);
    setHeld(false);
    setFailure(null);
  };

  const selectOneItem = () => {
    handleArea({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
    if (window.matchMedia("(max-width: 1023px)").matches) scrollToTop();
  };

  // The phone strip takes over once the photo has scrolled out of view under the navbar
  useEffect(() => {
    if (!columnRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setScrolledPast(!entry.isIntersecting && entry.boundingClientRect.top < 90),
      { rootMargin: "-90px 0px 0px 0px" },
    );
    observer.observe(columnRef.current);
    return () => observer.disconnect();
  }, [openFailed]);

  // The strip's small picture: the middle square of the searched area
  useEffect(() => {
    if (!bitmap) return;
    const { x, y, w, h } = areaRect(area, bitmap.width, bitmap.height);
    const side = Math.min(w, h);
    cropRef.current?.getContext("2d").drawImage(bitmap, x + (w - side) / 2, y + (h - side) / 2, side, side, 0, 0, 88, 88);
  }, [bitmap, area]);

  if (openFailed) return <EmptyState error={OPEN_FAILED} over={over} onPick={onPick} />;

  const closeCount = shown ? groupMatches(shown.result).close.length : 0;
  const allCount = shown?.result.length ?? 0;
  const stripText = busy || !shown
    ? "Searching…"
    : closeCount
      ? `${closeCount} close ${closeCount === 1 ? "match" : "matches"}`
      : allCount
        ? `${allCount} related`
        : "No close match";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,40%)_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
      <div ref={columnRef} className="lg:sticky lg:top-28">
        <div className="rounded-panel bg-[rgb(4_7_13/0.7)] border border-hairline p-2.5 lg:p-5 lg:h-[calc(100vh-212px)] flex flex-col gap-3 lg:gap-5">
          <div className="flex-1 min-h-0 flex items-center justify-center">
            {photo.width ? (
              <PhotoLens
                src={url}
                width={photo.width}
                height={photo.height}
                area={area}
                busy={busy}
                onDragStart={() => setHeld(true)}
                onArea={handleArea}
              />
            ) : (
              <div className="h-40" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="w-full sm:w-auto sm:flex-1 text-xs text-fg-secondary">Move or resize the box to search one item</p>
            {area && (
              <button type="button" onClick={() => handleArea(null)} className={PILL}>
                Whole photo
              </button>
            )}
            <button type="button" onClick={onPick} className={PILL}>
              Change photo
            </button>
          </div>
        </div>
      </div>

      <div
        className={`min-w-0 transition-opacity duration-200 ${busy && shown ? "opacity-35" : ""}`}
        aria-live="polite"
        aria-busy={busy}
      >
        {mustSignIn || error ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm text-danger">{mustSignIn ? SIGN_IN_TO_SEARCH : error}</p>
            <button type="button" onClick={mustSignIn ? () => openAuth("login") : onPick} className={PLAIN}>
              {mustSignIn ? "Sign in" : "Choose another photo"}
            </button>
          </div>
        ) : shown ? (
          <div className={stored && stored !== restored ? "photo-rise" : undefined}>
            <Results data={shown} onSelectItem={selectOneItem} />
          </div>
        ) : (
          <div className={GRID}>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="aspect-[4/3.9] rounded-tile bg-tint-2" />
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={scrollToTop}
        className={`${scrolledPast && !problem ? "flex" : "hidden"} lg:hidden fixed inset-x-4 z-30 top-[84px] [[data-nav-hidden]_&]:top-3 h-14 pl-1.5 pr-4 rounded-tile border border-hairline-strong bg-glass/90 backdrop-blur-md shadow-raise items-center gap-3 text-left transition-[top] duration-[350ms] ease-out motion-reduce:transition-none`}
      >
        <canvas ref={cropRef} width={88} height={88} className="w-11 h-11 rounded-control shrink-0" />
        <span className="flex-1 min-w-0 truncate text-sm text-fg">{stripText}</span>
        <span className="text-xs font-medium text-action">Edit</span>
      </button>
    </div>
  );
}

export default function PhotoSearchPage() {
  const photo = usePhoto();
  const { choosePhoto, onFileChange } = usePhotoPicker();
  const fileInputRef = useRef(null);
  const [over, setOver] = useState(false); // files are being dragged over the page
  const pick = () => fileInputRef.current?.click();

  // The whole page takes a dropped or pasted photo. What the search popup handled is left alone
  useEffect(() => {
    const paste = (e) => {
      const file = pastedImage(e);
      if (e.defaultPrevented || !file) return;
      e.preventDefault();
      choosePhoto(file);
    };
    const dragOver = (e) => {
      if (e.defaultPrevented || !hasFiles(e)) return;
      // Without this the browser opens the dropped file
      e.preventDefault();
      setOver(true);
    };
    const dragLeave = (e) => {
      if (!e.relatedTarget) setOver(false);
    };
    const drop = (e) => {
      setOver(false);
      if (e.defaultPrevented || !hasFiles(e)) return;
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) choosePhoto(file);
    };
    const listeners = { paste, dragover: dragOver, dragleave: dragLeave, drop };
    Object.entries(listeners).forEach(([type, fn]) => window.addEventListener(type, fn));
    return () => Object.entries(listeners).forEach(([type, fn]) => window.removeEventListener(type, fn));
  }, [choosePhoto]);

  return (
    <main className="w-full min-h-screen text-fg font-sans pt-8 sm:pt-10 pb-16">
      <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 md:px-[0.5in]">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-fg font-sans mb-4">Search by photo</h1>
        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onFileChange} />
        {!photo || photo.refused ? (
          <EmptyState error={photo && REFUSED[photo.refused]} over={over} onPick={pick} />
        ) : (
          <PhotoWork key={photo.n} photo={photo} over={over} onPick={pick} />
        )}
      </div>
    </main>
  );
}
