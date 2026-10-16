"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nav } from "@/content/ecell";

const go = (href: string) => {
  if (href.startsWith("#")) document.querySelector(href)?.scrollIntoView(); // smooth via CSS scroll-behavior
  else window.open(href, "_blank", "noopener");
};

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const towerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLSpanElement[]>([]);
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
        onNavigate: (i) => go(nav[i].href),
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

      {/* names of the navigation coins; the scene keeps each under its coin (the header has the same links for keyboard and screen readers) */}
      {nav.map((n, i) => (
          <span
            key={n.label}
            ref={(el) => {
              if (el) labelsRef.current[i] = el;
            }}
            aria-hidden
            className={`hero-coin-label pointer-events-none absolute left-0 top-0 z-0 ${scene === "ready" ? "" : "opacity-0"}`}
          >
            {n.label}
          </span>
      ))}

      {/* readability veil: darkens whatever drifts behind the copy */}
      <div aria-hidden className="hero-veil pointer-events-none absolute inset-0 -z-10" />

      <header className="relative flex flex-wrap items-center justify-between gap-y-4 px-[clamp(1.25rem,5vw,5rem)] pt-[clamp(1.25rem,3vw,2.25rem)]">
        <Link href="/" className="flex items-center gap-3 rounded-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-champagne">
          <Image src="/images/ecell-logo.png" alt="" width={306} height={476} priority className="h-11 w-auto sm:h-12" />
          <span className="flex items-baseline gap-3">
            <span className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.02em]">E-Cell</span>
            <span className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-neutral-gold">NIT Trichy</span>
          </span>
        </Link>
        <nav aria-label="Main" className="w-full sm:w-auto">
          <ul className="flex justify-between gap-x-[clamp(1.25rem,3vw,2.5rem)] sm:justify-end">
            {nav.map((n) => (
              <li key={n.label}>
                <a
                  href={n.href}
                  {...(n.href.startsWith("#") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  className="text-[0.82rem] font-medium tracking-[0.04em] text-ivory/75 transition-colors duration-300 hover:text-champagne focus-visible:text-champagne focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-champagne"
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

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
          <p className="hero-rise mt-[clamp(1rem,2vw,1.75rem)] max-w-[22ch] font-display text-[clamp(1.35rem,2.6vw,2.25rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ivory/80 [animation-delay:500ms]">
            Where bold ideas find <span className="text-champagne">capital.</span>
          </p>
        </div>
      </div>
    </section>
  );
}
