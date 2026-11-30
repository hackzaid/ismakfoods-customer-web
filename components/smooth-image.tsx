"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect } from "react";

/** A next/image that fades in once the photo has loaded, over the muted placeholder behind it. */
export function SmoothImage({ className, alt, ...props }: ImageProps) {
  // The fade controller can mark a photo loaded before this part of the page hydrates; that attribute is expected.
  return <Image {...props} alt={alt} className={["smooth-img", className].filter(Boolean).join(" ")} suppressHydrationWarning />;
}

/**
 * Marks each `.smooth-img` as loaded from the browser's own load event (captured once for the whole page),
 * then switches the fade on. Photos already loaded are marked first, so nothing that has arrived is ever
 * hidden, and without JavaScript the fade never switches on at all.
 */
export function ImageFadeController() {
  useEffect(() => {
    const mark = (img: HTMLImageElement) => img.setAttribute("data-loaded", "true");
    const onLoad = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLImageElement && target.classList.contains("smooth-img")) mark(target);
    };
    document.addEventListener("load", onLoad, true);
    document.addEventListener("error", onLoad, true);
    document.querySelectorAll<HTMLImageElement>("img.smooth-img").forEach((img) => {
      if (img.complete) mark(img);
    });
    document.documentElement.classList.add("img-fade");
    return () => {
      document.removeEventListener("load", onLoad, true);
      document.removeEventListener("error", onLoad, true);
    };
  }, []);
  return null;
}
