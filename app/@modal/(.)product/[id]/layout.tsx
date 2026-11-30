import { ViewTransition, type ReactNode } from "react";

/**
 * Stays mounted while the dish loads, so the dialog animates once on open (skeleton or dish, whichever
 * shows first) and once on close. Backdrop and panel are separate transitions: one fades, one rises.
 */
export default function ProductModalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ViewTransition enter="fade-in" exit="fade-out" default="none">
        <div className="dialog-backdrop" aria-hidden />
      </ViewTransition>
      <ViewTransition enter="dialog-enter" exit="dialog-exit" default="none">
        <div className="dialog-host">{children}</div>
      </ViewTransition>
    </>
  );
}
