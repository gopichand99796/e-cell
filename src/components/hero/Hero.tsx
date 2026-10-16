"use client";

import { useEffect, useRef, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import { nav } from "@/content/ecell";

const coins = nav.filter((n) => n.coin !== false); // Contact stays a header link only

const go = (href: string) => {
  if (href.startsWith("/#")) document.querySelector(href.slice(1))?.scrollIntoView(); // smooth via CSS scroll-behavior
  else window.location.assign(href);
};

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const towerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLAnchorElement[]>([]);
  const [scene, setScene] = useState<"loading" | "ready" | "fallback">("loading");

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // three.js loads in its own chunk after the page has painted
    import("./CapitalScene").then(({ createCapitalScene }) => {
      if (cancelled || !canvasRef.current) return;
      const ctrl = createCapitalScene(canvasRef.current, {
        reducedMotion,
        onFirstFrame: () => setScene("ready"),
        navLabels: labelsRef.current,
        onNavigate: (i) => go(coins[i].href),
      });
      if (ctrl) dispose = ctrl.dispose;
      else setScene("fallback");
    });
    // the tower drifts against the pointer, a few px, so it reads as a far-off layer behind the coins
    const onPointer = (e: PointerEvent) => {
      const t = towerRef.current;
      if (!t) return;
      t.style.setProperty("--tower-x", `${(e.clientX / window.innerWidth - 0.5) * -18}px`);
      t.style.setProperty("--tower-y", `${(e.clientY / window.innerHeight - 0.5) * -10}px`);
    };
    if (!reducedMotion) window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelled = true;
      dispose?.();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="sticky top-0 isolate flex min-h-[100svh] w-full flex-col overflow-hidden bg-ink text-ivory"
    >
      {/* atmosphere: warm volumetric haze behind the stream, never behind the headline */}
      <div aria-hidden className="hero-atmosphere absolute inset-0 -z-20" />
      {/* faded NIT Trichy clock tower (Administrative Building) */}
      <div ref={towerRef} aria-hidden className="hero-tower pointer-events-none absolute -z-[15]" />

      <canvas
        ref={canvasRef}
        aria-hidden
        className={`hero-push pointer-events-none absolute inset-0 -z-10 h-full w-full transition-opacity duration-[1800ms] ease-out ${
          scene === "ready" ? "opacity-100" : "opacity-0"
        }`}
      />
      {scene === "fallback" && (
        <div aria-hidden className="hero-fallback absolute inset-0 -z-10">
          <span className="hero-fallback-glyph font-display">₹</span>
        </div>
      )}

      {/* coin navigation: each name is a real link the scene keeps under its coin, so it works by keyboard too */}
      <nav aria-label="Coin navigation" className="contents">
        {coins.map((n, i) => (
          <a
            key={n.label}
            href={n.href}
            hidden={scene === "fallback"}
            tabIndex={scene === "ready" ? undefined : -1}
            ref={(el) => {
              if (el) labelsRef.current[i] = el;
            }}
            className={`hero-coin-label absolute left-0 top-0 z-10 ${scene === "ready" ? "" : "pointer-events-none opacity-0"}`}
          >
            {n.label}
          </a>
        ))}
      </nav>

      {/* readability veil: darkens whatever drifts behind the copy */}
      <div aria-hidden className="hero-veil pointer-events-none absolute inset-0 -z-10" />

      {/* without WebGL there are no coins, so the header lists every destination */}
      <SiteHeader links={scene === "fallback" ? nav : undefined} />

      {/* darkens the whole hero as the About section slides over it (scroll-driven, see globals.css) */}
      <div aria-hidden className="hero-dim pointer-events-none absolute inset-0" />

      <div className="hero-exit relative flex flex-1 items-end px-[clamp(1.25rem,5vw,5rem)] pb-[clamp(2.5rem,8vh,6rem)] landscape:items-center landscape:pb-0">
        <div>
          <h1
            id="hero-title"
            className="hero-rise hero-wordmark font-display font-bold uppercase text-[clamp(5.25rem,27vw,9rem)] md:text-[clamp(8rem,16vw,16rem)] [animation-delay:200ms]"
          >
            E<span className="text-champagne">-</span>Cell<span className="sr-only"> NIT Trichy</span>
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
      </div>
    </section>
  );
}
