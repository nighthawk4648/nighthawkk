"use client";
import React, { useEffect, useRef, useState } from "react";
import { FiDownload } from "react-icons/fi";
import { useAuth } from "@/contexts/AuthContext";
import { canDownloadFree, countFreeDownload, getStore } from "@/utils/freeDownloads";
import { RESOLUTIONS, textureMaps } from "@/utils/polyhaven";
import { sendAction } from "@/utils/visits";

const fail = (what) => {
  throw new Error(what);
};

export default function TextureDownload({ id, name }) {
  const { user, loading, openAuth } = useAuth();
  const [resolution, setResolution] = useState("2k");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null); // { done, total }
  const [failed, setFailed] = useState(false);
  const [limited, setLimited] = useState(false);
  const controllerRef = useRef(null);
  const aliveRef = useRef(false);

  // Leaving the page cancels the download silently
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      controllerRef.current?.abort();
    };
  }, []);

  const handleDownload = async () => {
    if (controllerRef.current) return;

    // Signed-out visitors get a limited number of free downloads, counted in this browser
    const signedOut = !user && !loading;
    if (signedOut && !canDownloadFree(getStore())) {
      setLimited(true);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    controllerRef.current = controller;
    setLimited(false);
    setFailed(false);
    setProgress(null);
    setBusy(true);

    try {
      const listing = await fetch(`https://api.polyhaven.com/files/${encodeURIComponent(id)}`, { signal });
      if (!listing.ok) fail(`files ${listing.status}`);
      const maps = textureMaps(await listing.json(), resolution);
      if (!maps.length) fail("no maps");

      let done = 0;
      setProgress({ done, total: maps.length });
      const files = await Promise.all(
        maps.map(async (map) => {
          const response = await fetch(map.url, { signal });
          if (!response.ok) fail(`${map.name} ${response.status}`);
          const blob = await response.blob();
          if (blob.size !== map.size) fail(`${map.name} incomplete`);
          done += 1;
          if (aliveRef.current) setProgress({ done, total: maps.length });
          return { name: map.name, input: blob };
        }),
      );

      files.push({
        name: "license.txt",
        input: `${name}\nSource: Poly Haven, https://polyhaven.com/a/${id}\nLicense: CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/\n`,
      });
      const { downloadZip } = await import("client-zip");
      const zip = await downloadZip(files).blob();
      signal.throwIfAborted();

      const url = URL.createObjectURL(zip);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `${id}_${resolution}.zip`;
      document.body.appendChild(a);
      a.click();
      sendAction("download");
      document.body.removeChild(a);
      // Revoking at once breaks the save in some browsers
      setTimeout(() => URL.revokeObjectURL(url), 60000);

      if (signedOut) countFreeDownload(getStore());
    } catch {
      controller.abort(); // stop the other requests
      if (aliveRef.current) setFailed(true);
    } finally {
      controllerRef.current = null;
      if (aliveRef.current) {
        setBusy(false);
        setProgress(null);
      }
    }
  };

  return (
    <div className="space-y-3">
      <fieldset className="flex items-center gap-2 font-mono text-xs" disabled={busy}>
        <legend className="sr-only">Resolution</legend>
        {RESOLUTIONS.map((res) => (
          <label key={res} className="flex-1 cursor-pointer has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
            <input
              type="radio"
              name="texture-resolution"
              value={res}
              checked={resolution === res}
              onChange={() => setResolution(res)}
              className="sr-only peer"
            />
            <span className="block text-center py-2 rounded-control border border-hairline bg-tint-1 text-fg-secondary transition-colors peer-checked:bg-action/10 peer-checked:border-action peer-checked:text-action peer-focus-visible:ring-2 peer-focus-visible:ring-action">
              {res.toUpperCase()}
            </span>
          </label>
        ))}
      </fieldset>

      <button
        type="button"
        onClick={handleDownload}
        disabled={busy}
        className="w-full bg-action hover:bg-action-hover active:bg-action-pressed text-canvas font-semibold text-sm py-3.5 px-4 rounded-full shadow-glow flex items-center justify-center gap-2 transition-all cursor-pointer font-sans disabled:cursor-not-allowed disabled:opacity-70"
      >
        <FiDownload className="w-4 h-4" />
        <span>{busy ? "Downloading..." : "Download"}</span>
      </button>

      <p aria-live="polite" className="text-xs font-mono text-fg-secondary">
        {progress ? `Downloading ${progress.done} of ${progress.total}` : ""}
      </p>

      {failed && (
        <p role="alert" className="text-xs text-fg-secondary">
          The download from Poly Haven didn&apos;t finish. Please try again.
        </p>
      )}

      {limited && !user && (
        <div role="status" className="text-xs text-fg-secondary space-y-2">
          <p>You&apos;ve used your free download. Sign in or create a free Sketch shaper account to download more. It&apos;s free.</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => openAuth("login")}
              className="flex-1 py-2 rounded-full border border-hairline text-fg hover:bg-tint-2 transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => openAuth("signup")}
              className="flex-1 py-2 rounded-full bg-action hover:bg-action-hover text-canvas font-semibold transition-colors cursor-pointer"
            >
              Create account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
