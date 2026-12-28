"use client";

import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PHOTO_PATH, setPhoto } from "@/utils/photoStore";

// Every way of choosing a photo ends on the search-by-photo page
export function usePhotoPicker() {
  const router = useRouter();
  const pathname = usePathname();

  const choosePhoto = useCallback(
    (file) => {
      setPhoto(file);
      if (pathname !== PHOTO_PATH) router.push(PHOTO_PATH);
    },
    [router, pathname],
  );

  // For a hidden <input type="file">
  const onFileChange = useCallback(
    (e) => {
      const file = e.target.files[0];
      // Reset, so choosing the same photo again still fires
      e.target.value = "";
      if (file) choosePhoto(file);
    },
    [choosePhoto],
  );

  return { choosePhoto, onFileChange };
}
