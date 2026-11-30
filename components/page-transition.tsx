"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";

/**
 * Safety net: a view transition needs animation frames. If the page gets none (a background or throttled
 * tab, a slow device), a transition can stall and hold the navigation with it. Any transition still running
 * after 1.5 s is skipped, so the new page always appears.
 */
function guardViewTransitions() {
  if (typeof document === "undefined" || !document.startViewTransition) return;
  const marker = "__ismakViewTransitionGuard";
  const doc = document as Document & Record<string, unknown>;
  if (doc[marker]) return;
  doc[marker] = true;
  const original = document.startViewTransition.bind(document);
  document.startViewTransition = ((update?: unknown) => {
    const transition = original(update as never);
    const timer = window.setTimeout(() => transition.skipTransition(), 1500);
    transition.finished.finally(() => window.clearTimeout(timer)).catch(() => undefined);
    return transition;
  }) as typeof document.startViewTransition;
}

guardViewTransitions();

/**
 * Cross-fades page content on navigation. Keyed by the route segments of the main slot only, so
 * opening a dish in the dialog (a parallel route) leaves the menu underneath untouched.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const key = useSelectedLayoutSegments().join("/") || "home";
  return (
    <ViewTransition key={key} enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
