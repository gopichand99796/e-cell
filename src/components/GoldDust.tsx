"use client";

import { useEffect, useRef } from "react";
import { createGoldDust } from "@/components/goldDustField";

// one persistent gold-flake layer over the whole site; it never takes clicks or scrolls
export default function GoldDust() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const dust = createGoldDust(ref.current!, {
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
    return () => dust?.dispose();
  }, []);
  return <canvas ref={ref} aria-hidden className="gold-dust pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}
