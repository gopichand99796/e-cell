"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createNoteCarousel, slotStyle } from "@/components/noteCarousel";
import { initiatives } from "@/content/ecell";

const N = initiatives.length;
const pad = (n: number) => String(n).padStart(2, "0");
// starting offset of each note from the centre, wrapped: E-Summit in front, Build 0 to 1 on its left
const wrap = (o: number) => ((((o + N / 2) % N) + N) % N) - N / 2;

// guilloche rosette: phase-shifted wavy rings woven into a fine lattice, drawn once as an SVG data URI
const rosette = (() => {
  const rings: string[] = [];
  const ring = (base: number, amp: number, waves: number, copies: number) => {
    for (let j = 0; j < copies; j++) {
      const pts: string[] = [];
      for (let t = 0; t <= Math.PI * 2 + 0.01; t += 0.035) {
        const r = base + amp * Math.sin(waves * t + (j / copies) * Math.PI * 2);
        pts.push(`${(90 + r * Math.cos(t)).toFixed(1)},${(90 + r * Math.sin(t)).toFixed(1)}`);
      }
      rings.push(`<polyline points="${pts.join(" ")}"/>`);
    }
  };
  ring(70, 8, 12, 14);
  ring(44, 6, 9, 10);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><g fill="none" stroke="#b68a4a" stroke-opacity=".22" stroke-width=".3">${rings.join("")}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();

export default function InitiativesCarousel() {
  const [active, setActive] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const ctrl = useRef<ReturnType<typeof createNoteCarousel>>(null);

  useEffect(() => {
    const c = createNoteCarousel(stage.current!, {
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onChange: setActive,
    });
    ctrl.current = c;
    return c.dispose;
  }, []);

  const current = initiatives[active];

  return (
    <div className="note-scene mt-[clamp(2rem,5vw,3.5rem)]">
      <div
        ref={stage}
        role="region"
        aria-roledescription="carousel"
        aria-label="E-Cell initiatives"
        tabIndex={0}
        className="note-stage relative touch-pan-y select-none outline-none focus-visible:ring-1 focus-visible:ring-champagne/60"
        style={{ "--rosette": rosette } as CSSProperties}
      >
        <div aria-hidden className="note-floor" />
        {initiatives.map((it, i) => {
          const o = wrap(i);
          const st = slotStyle(o);
          return (
            <div
              key={it.name}
              data-offset={o}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${N}: ${it.name}`}
              aria-hidden={o !== 0}
              className={`note-slot ${o === 0 ? "is-front" : ""}`}
              style={{ transform: st.transform, opacity: st.opacity, zIndex: st.zIndex }}
            >
              <article className="note">
                <div className="note-photo">
                  <Image src={it.image} alt={`Photo from ${it.name}`} fill sizes="(max-width: 768px) 50vw, 420px" draggable={false} />
                </div>
                <div className="note-panel">
                  <div className="flex items-start justify-between gap-3">
                    <p className="note-issuer">E-Cell · NIT Trichy</p>
                    <span className="note-denom" aria-hidden>
                      {pad(i + 1)}
                    </span>
                  </div>
                  <h3 className="note-name">{it.name}</h3>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="note-promise">Backed by ideas</p>
                      <p className="note-serial" aria-hidden>
                        EC {pad(i + 1)} · NITT · 2005
                      </p>
                    </div>
                    <span className="note-seal" aria-hidden>
                      ₹
                    </span>
                  </div>
                </div>
                <span aria-hidden className="note-shade" style={{ opacity: st.shade }} />
                <p className="note-microprint" aria-hidden>
                  {"ENTREPRENEURSHIP CELL · NIT TIRUCHIRAPPALLI · ".repeat(6)}
                </p>
              </article>
            </div>
          );
        })}
      </div>

      <div className="mt-[clamp(1.5rem,3vw,2.5rem)] flex items-center justify-center gap-6">
        <button type="button" onClick={() => ctrl.current?.step(-1)} aria-label="Previous initiative" className="note-arrow">
          ←
        </button>
        <p aria-live="polite" className="min-w-[5.5rem] text-center text-[0.8rem] font-medium tracking-[0.24em] text-ivory/70 tabular-nums">
          <span className="text-champagne">{pad(active + 1)}</span> / {pad(N)}
          <span className="sr-only">: {current.name}</span>
        </p>
        <button type="button" onClick={() => ctrl.current?.step(1)} aria-label="Next initiative" className="note-arrow">
          →
        </button>
      </div>

      <div className="mx-auto mt-[clamp(2rem,4vw,3rem)] grid max-w-[64rem] gap-4 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-16">
        <p className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.025em] text-ivory">{current.name}</p>
        <div className="flex max-w-[38rem] flex-col gap-4 text-[1rem] leading-[1.75] text-ivory/68">
          {current.body.slice(0, current.points ? 2 : undefined).map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          {current.points && (
            <>
              <ul className="flex flex-col gap-2 text-ivory/80">
                {current.points.map((pt) => (
                  <li key={pt} className="flex gap-3">
                    <span aria-hidden className="mt-[0.8em] h-px w-3 shrink-0 bg-antique" />
                    {pt}
                  </li>
                ))}
              </ul>
              {current.body.slice(2).map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
