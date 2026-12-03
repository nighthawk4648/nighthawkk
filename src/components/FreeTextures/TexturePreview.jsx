"use client";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { textureMaps, tiledSizeText } from "@/utils/polyhaven";

const SIZES = [1, 2, 3, 4];

export default function TexturePreview({ id, name, image, dimensions }) {
  const [n, setN] = useState(1);
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const controller = useRef(null);

  useEffect(() => () => controller.current?.abort(), []);

  // The 1k color map is fetched once, on the first tiled view
  function pick(next) {
    setN(next);
    if (next === 1 || url || controller.current) return;
    controller.current = new AbortController();
    fetch(`https://api.polyhaven.com/files/${encodeURIComponent(id)}`, { signal: controller.current.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((json) => {
        const found = textureMaps(json, "1k")[0]?.url;
        if (!found) throw new Error("no color map");
        setUrl(found);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setFailed(true);
        setN(1);
      });
  }

  const [w, h] = dimensions ?? [];
  const ratio = w > 0 && h > 0 ? w / h : 1;
  const tiled = n > 1 && url;
  const caption = n > 1 ? tiledSizeText(dimensions, n) : "";

  return (
    <div className="lg:col-span-8">
      <div
        aria-busy={n > 1 && !url}
        className="bg-surface/50 border border-line rounded-panel overflow-hidden"
      >
        <ViewTransition name={`asset-img-ph-${id}`} share="morph" default="none">
          {tiled ? (
            <div
              role="img"
              aria-label={`${name} tiled ${n}×${n}`}
              className="w-full mx-auto"
              style={{
                backgroundImage: `url("${url}")`,
                backgroundSize: `${100 / n}% ${100 / n}%`,
                backgroundRepeat: "repeat",
                aspectRatio: w > 0 && h > 0 ? `${w} / ${h}` : "1 / 1",
                maxWidth: `${70 * ratio}vh`, // keeps the 70vh height cap without squeezing the tiles
              }}
            />
          ) : (
            // Plain img: loads straight from the Poly Haven CDN and keeps our image optimizer out of it
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} width={1024} height={1024} alt={name} className="w-full h-auto max-h-[70vh] object-contain" />
          )}
        </ViewTransition>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {(failed ? SIZES.slice(0, 1) : SIZES).map((size) => (
          <button
            key={size}
            type="button"
            aria-pressed={n === size}
            onClick={() => pick(size)}
            className={`min-h-10 min-w-12 sm:min-h-0 sm:min-w-0 rounded-full px-3 py-1 text-xs font-mono transition-colors ${
              n === size ? "bg-tint-3 text-fg" : "text-fg-secondary hover:text-fg hover:bg-tint-2"
            }`}
          >
            {size === 1 ? "1×" : `${size}×${size}`}
          </button>
        ))}
        {caption && <span className="text-xs text-fg-muted">Showing {caption} of surface</span>}
      </div>
    </div>
  );
}
