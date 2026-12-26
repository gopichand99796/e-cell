"use client";

import { useEffect, useRef, useState } from "react";
import { prepareEntrance } from "./riseTimeline";

export default function Hero() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const towerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const entrance = prepareEntrance(reducedMotion);
    // three.js loads in its own chunk after the page has painted
    import("./CapitalScene").then(({ createCapitalScene }) => {
      const canvas = document.querySelector<HTMLCanvasElement>("#capital-flow");
      if (cancelled || !canvas) return;
      const ctrl = createCapitalScene(canvas, {
        reducedMotion,
        entrance,
      });
      if (ctrl) dispose = ctrl.dispose;
      else {
        entrance?.close();
        setFallback(true);
      }
    }).catch(() => {
      entrance?.close();
      if (!cancelled) setFallback(true);
    });
    // the tower drifts against the pointer, a few px, so it reads as a far-off layer behind the coins
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || window.scrollY > window.innerHeight) return;
      titleRef.current?.style.setProperty("--light", (e.clientX / window.innerWidth * 90 + 5) + "%");
      const t = towerRef.current;
      if (!t) return;
      t.style.setProperty("--tower-x", `${(e.clientX / window.innerWidth - 0.5) * -18}px`);
      t.style.setProperty("--tower-y", `${(e.clientY / window.innerHeight - 0.5) * -10}px`);
    };
    if (!reducedMotion) window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelled = true;
      entrance?.close(false);
      dispose?.();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <>
      <div aria-hidden className="sticky top-0 col-start-1 row-start-1 h-[100svh] overflow-hidden isolate bg-ink">
        {/* atmosphere: warm volumetric haze behind the stream, never behind the headline */}
        <div aria-hidden className="hero-atmosphere absolute inset-0 -z-20" />
        {/* faded NIT Trichy clock tower (Administrative Building) */}
        <div ref={towerRef} aria-hidden className="hero-tower pointer-events-none absolute -z-[15]" />
      </div>

      <section
        id="hero"
        aria-labelledby="hero-title"
        className="sticky top-0 col-start-1 row-start-1 z-30 isolate flex min-h-[100svh] w-full flex-col overflow-hidden text-ivory"
      >
        {fallback && (
          <div aria-hidden className="hero-fallback absolute inset-0 -z-10">
            <span className="hero-fallback-glyph font-display">₹</span>
          </div>
        )}

        {/* readability veil: darkens whatever drifts behind the copy */}
        <div aria-hidden className="hero-veil pointer-events-none absolute inset-0 -z-10" />

        {/* darkens the whole hero as the About section slides over it (scroll-driven, see globals.css) */}
        <div aria-hidden className="hero-dim pointer-events-none absolute inset-0" />

        <div className="hero-exit pt-[var(--header-height)] relative flex flex-1 items-end px-[clamp(1.25rem,5vw,5rem)] pb-[clamp(2.5rem,8vh,6rem)] landscape:items-center landscape:pb-0">
          <div>
            <h1
              ref={titleRef}
              id="hero-title"
              aria-label="E-Cell NIT Trichy"
              className="hero-rise hero-wordmark font-display font-bold uppercase text-[clamp(5.25rem,27vw,9rem)] md:text-[clamp(8rem,16vw,16rem)] [animation-delay:200ms]"
            >
              <span className="hero-metal">E-Cell</span>
            </h1>
            <p
              aria-hidden
              className="hero-rise mt-[clamp(0.75rem,1.4vw,1.25rem)] font-display text-[clamp(1rem,2.1vw,1.9rem)] font-semibold uppercase tracking-[0.42em] text-champagne [animation-delay:350ms]"
            >
              NIT Trichy
            </p>
            <p className="hero-rise mt-[clamp(1rem,2vw,1.75rem)] max-w-[22ch] font-display text-[clamp(1.35rem,2.6vw,2.25rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ivory/80 [animation-delay:500ms]">
              Where bold ideas find <span className="text-champagne">capital.</span>
            </p>
          </div>
          <a href="#about" className="hero-scroll" aria-label="Scroll down to About E-Cell">
            Scroll down
            <svg aria-hidden width="24" height="16" viewBox="0 0 24 16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="m4 2 8 6 8-6M4 8l8 6 8-6" />
            </svg>
          </a>
        </div>
      </section>
    </>
  );
}
