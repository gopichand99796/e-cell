"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { initiatives } from "@/content/ecell";

const N = initiatives.length;
const pad = (n: number) => String(n).padStart(2, "0");
// signed distance from the centre, wrapped so the ring has no ends: -3..3 for seven notes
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
  const [index, setIndex] = useState(0); // unbounded, so moves always take the short way round
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; moved: boolean } | null>(null);
  const lastInput = useRef(0);
  const hovering = useRef(false);

  const active = ((index % N) + N) % N;
  const go = (step: number) => {
    lastInput.current = Date.now();
    setIndex((i) => i + step);
  };

  // slow autoplay; waits while hovered, focused or recently used, and never runs with reduced motion
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const el = stage.current;
      if (!el || hovering.current || el.contains(document.activeElement)) return;
      if (Date.now() - lastInput.current < 10000) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      setIndex((i) => i + 1);
    }, 6500);
    return () => clearInterval(id);
  }, []);

  const spacing = () => (stage.current?.querySelector<HTMLElement>(".note")?.offsetWidth ?? 600) * 0.55;

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button")) return;
    gesture.current = { x: e.clientX, moved: false };
    lastInput.current = Date.now();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = stage.current!;
    const g = gesture.current;
    if (g) {
      const dx = e.clientX - g.x;
      if (!g.moved && Math.abs(dx) > 6) {
        g.moved = true;
        setDragging(true);
        el.setPointerCapture(e.pointerId);
      }
      if (g.moved) setDrag(-dx / spacing());
      return;
    }
    // light tilt on the front note, following the pointer
    const r = el.getBoundingClientRect();
    el.style.setProperty("--tilt-x", `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`);
    el.style.setProperty("--tilt-y", `${((e.clientY - r.top) / r.height - 0.5) * -8}deg`);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.moved) {
      // a short flick still counts as one step
      const step = Math.round(drag) || (Math.abs(drag) > 0.12 ? Math.sign(drag) : 0);
      setDragging(false);
      setDrag(0);
      go(step);
      return;
    }
    // the 3D-pushed side notes sit behind the stage plane for hit testing, so look through it
    const card = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map((el) => el.closest<HTMLElement>("[data-offset]"))
      .find(Boolean);
    if (card) go(Number(card.dataset.offset)); // tap a side note to bring it forward
  };

  const current = initiatives[active];

  return (
    <div className="mt-[clamp(2rem,5vw,3.5rem)]">
      <div
        ref={stage}
        role="region"
        aria-roledescription="carousel"
        aria-label="E-Cell initiatives"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        onPointerEnter={() => (hovering.current = true)}
        onPointerLeave={(e) => {
          hovering.current = false;
          onPointerUp(e);
          e.currentTarget.style.setProperty("--tilt-x", "0deg");
          e.currentTarget.style.setProperty("--tilt-y", "0deg");
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`note-stage relative touch-pan-y select-none outline-none focus-visible:ring-1 focus-visible:ring-champagne/60 ${dragging ? "is-dragging" : ""}`}
        style={{ "--rosette": rosette } as CSSProperties}
      >
        <div aria-hidden className="note-floor" />
        {initiatives.map((it, i) => {
          const o = wrap(i - index - drag);
          const a = Math.abs(o);
          const front = Math.round(o) === 0 && !dragging;
          return (
            <div
              key={it.name}
              data-offset={Math.round(o)}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${N}: ${it.name}`}
              aria-hidden={Math.round(o) !== 0}
              className={`note-slot ${front ? "is-front" : ""} ${a < 0.5 ? "" : "cursor-pointer"}`}
              style={{
                transform: `translateX(calc(-50% + ${o * 55}%)) translateZ(${-a * 230}px) rotateY(${-Math.max(-2, Math.min(2, o)) * 24}deg) scale(${1 - Math.min(a, 3) * 0.05})`,
                opacity: a > 2.6 ? 0 : 1 - Math.max(0, a - 1) * 0.4,
                zIndex: 100 - Math.round(a * 10),
                filter: `brightness(${1 - Math.min(a, 2) * 0.25})`,
              }}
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
                <p className="note-microprint" aria-hidden>
                  {"ENTREPRENEURSHIP CELL · NIT TIRUCHIRAPPALLI · ".repeat(6)}
                </p>
              </article>
            </div>
          );
        })}
      </div>

      <div className="mt-[clamp(1.5rem,3vw,2.5rem)] flex items-center justify-center gap-6">
        <button type="button" onClick={() => go(-1)} aria-label="Previous initiative" className="note-arrow">
          ←
        </button>
        <p aria-live="polite" className="min-w-[5.5rem] text-center text-[0.8rem] font-medium tracking-[0.24em] text-ivory/70 tabular-nums">
          <span className="text-champagne">{pad(active + 1)}</span> / {pad(N)}
          <span className="sr-only">: {current.name}</span>
        </p>
        <button type="button" onClick={() => go(1)} aria-label="Next initiative" className="note-arrow">
          →
        </button>
      </div>

      <div className="mx-auto mt-[clamp(2rem,4vw,3rem)] grid max-w-[64rem] gap-4 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-16">
        <p className="font-serif text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] text-ivory">{current.name}</p>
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
