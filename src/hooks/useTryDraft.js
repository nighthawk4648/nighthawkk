import { useEffect, useState } from "react";
import { draftFrom, fileUrls, tryKind } from "@/utils/tryDraft";

// In the panel's test window: its unsaved draft of `kind` ("slider" or "popup"), else null.
// window is read only in the effect, so the pages stay static.
export function useTryDraft(kind) {
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    const opener = window.opener;
    if (tryKind(window.location.search, opener) !== kind) return;
    let urls = [];
    const release = () => {
      urls.forEach((address) => URL.revokeObjectURL(address));
      urls = [];
    };
    const onMessage = (event) => {
      const next = draftFrom(event, { kind, opener, dev: process.env.NODE_ENV !== "production" });
      if (!next) return;
      release();
      setDraft(
        fileUrls(next, (file) => {
          const address = URL.createObjectURL(file);
          urls.push(address);
          return address;
        }),
      );
    };
    window.addEventListener("message", onMessage);
    opener.postMessage({ type: "ss-try-ready", kind }, "*");
    return () => {
      window.removeEventListener("message", onMessage);
      release();
    };
  }, [kind]);

  return draft;
}
