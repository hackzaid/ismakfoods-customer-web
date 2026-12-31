"use client";

import { useEffect, useRef, useState } from "react";

/** Matches the delay on `.logo-loader`: waits shorter than this never show the loader at all. */
const SHOW_AFTER_MS = 200;
/** Once shown, the loader stays until its smile is fully drawn, so it never blinks past half finished. */
const HOLD_UNTIL_MS = 1100;

/** Turns "is it loading" into "should the brand loader be on screen". Hide the content while this is true. */
export function useLoaderHold(loading: boolean) {
  const [shown, setShown] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    if (loading) {
      since.current = performance.now();
      const timer = window.setTimeout(() => setShown(true), SHOW_AFTER_MS);
      return () => window.clearTimeout(timer);
    }
    const left = HOLD_UNTIL_MS - (performance.now() - since.current);
    const timer = window.setTimeout(() => setShown(false), Math.max(0, left));
    return () => window.clearTimeout(timer);
  }, [loading]);
  return loading || shown;
}
