"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `task` now and then every `everyMs` while the tab is visible; pauses in background tabs and catches up
 * as soon as the customer comes back. Pass `everyMs = null` to stop.
 */
export function usePolling(task: () => unknown, everyMs: number | null) {
  const latest = useRef(task);
  useEffect(() => {
    latest.current = task;
  }, [task]);

  useEffect(() => {
    if (everyMs === null) return;
    let timer: number | undefined;
    let stopped = false;
    const run = async () => {
      window.clearTimeout(timer);
      if (stopped) return;
      if (document.visibilityState === "visible") {
        try {
          await latest.current();
        } catch {
          // The task reports its own errors.
        }
      }
      if (!stopped) timer = window.setTimeout(run, everyMs);
    };
    const onVisible = () => { if (document.visibilityState === "visible") void run(); };
    void run();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [everyMs]);
}
