"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef } from "react";
import chef from "./brand/chef.webp";

const SMILE = "M0 0C19.352 11.058 43.048 11.058 62.4 0C45.023 16.587 17.377 16.587 0 0Z";

export function Smile({ className }: { className: string }) {
  return <svg className={className} viewBox="0 0 62.4 12.44" aria-hidden focusable="false"><path d={SMILE} /></svg>;
}

/** When the loader now on screen appeared. Lets the next one carry straight on instead of blinking off and on. */
let showingSince: number | null = null;
const alreadyShowing = () => showingSince !== null && performance.now() - showingSince > 200;

/**
 * The brand loader: the chef rises and falls while the logo's smile draws and clears beneath him.
 * For waits that hold a whole page or panel. Menu and dish pages keep their skeletons, buttons their small spinner.
 * Pair it with `useLoaderHold` where data can arrive quickly, so it is not cut off mid-smile.
 * Use it at 64px or wider; below that the chef is too small to read.
 */
export function LogoLoader({ label = "Loading", size = 96, showLabel = false }: { label?: string; size?: number; showLabel?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  // Checked as this loader replaces the last one, before paint; the old one only clears showingSince after that.
  useLayoutEffect(() => {
    if (alreadyShowing()) root.current?.classList.add("logo-loader--now");
  }, []);
  useEffect(() => {
    showingSince = performance.now();
    return () => { showingSince = null; };
  }, []);
  return (
    <div ref={root} className="logo-loader" role="status">
      <div className="logo-loader__art" style={{ width: size }}>
        <Image className="logo-loader__chef" src={chef} alt="" unoptimized loading="eager" />
        <div className="logo-loader__smile">
          <Smile className="logo-loader__track" />
          <div className="logo-loader__window"><Smile className="logo-loader__stroke" /></div>
        </div>
      </div>
      <span className={showLabel ? "logo-loader__label" : "sr-only"}>{label}</span>
    </div>
  );
}

/** The brand loader in the middle of an otherwise empty page. */
export function PageLoader({ label }: { label?: string }) {
  return <div className="page page--subtle page-loader"><LogoLoader label={label} /></div>;
}
