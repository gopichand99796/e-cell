"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createNoteCarousel, rosette, slotStyle } from "@/components/noteCarousel";
import { members } from "@/content/ecell";

const N = members.length;
const pad = (n: number) => String(n).padStart(2, "0");
const SPREAD = 80; // portrait notes are narrow, so neighbours sit further out than the initiative notes
const wrap = (o: number) => ((((o + N / 2) % N) + N) % N) - N / 2;

// same motion engine as the initiatives carousel; portrait "member notes" instead of landscape banknotes
export default function MembersCarousel() {
  const [active, setActive] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const ctrl = useRef<ReturnType<typeof createNoteCarousel>>(null);

  useEffect(() => {
    const c = createNoteCarousel(stage.current!, {
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onChange: setActive,
      spread: SPREAD,
    });
    ctrl.current = c;
    return c.dispose;
  }, []);

  return (
    <div className="note-scene mt-[clamp(1.5rem,4vw,3rem)]">
      <div
        ref={stage}
        role="region"
        aria-roledescription="carousel"
        aria-label="E-Cell members"
        tabIndex={0}
        className="note-stage member-stage relative touch-pan-y select-none outline-none focus-visible:ring-1 focus-visible:ring-champagne/60"
        style={{ "--rosette": rosette } as CSSProperties}
      >
        <div aria-hidden className="note-floor" />
        {members.map((m, i) => {
          const o = wrap(i);
          const st = slotStyle(o, SPREAD);
          return (
            <div
              key={m.name}
              data-offset={o}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${N}: ${m.name}, ${m.role}`}
              aria-hidden={o !== 0}
              className={`note-slot ${o === 0 ? "is-front" : ""}`}
              style={{ transform: st.transform, opacity: st.opacity, zIndex: st.zIndex }}
            >
              <article className="member-note">
                <p className="note-microprint" aria-hidden>
                  {"E-CELL NIT TRICHY · BACKED BY IDEAS · ".repeat(4)}
                </p>
                <div className="flex items-start justify-between gap-3">
                  <p className="note-issuer">E-Cell · NIT Trichy</p>
                  <span className="note-denom" aria-hidden>
                    {pad(i + 1)}
                  </span>
                </div>
                <div className="member-portrait">
                  <Image src={m.photo} alt={`Portrait of ${m.name}`} fill sizes="260px" draggable={false} />
                </div>
                <h3 className="member-name">{m.name}</h3>
                <p className="member-role">{m.role}</p>
                <div className="member-foot">
                  <p className="note-serial" aria-hidden>
                    EC · TEAM · {pad(i + 1)}
                  </p>
                  <span className="note-seal" aria-hidden>
                    ₹
                  </span>
                </div>
                <span aria-hidden className="note-shade" style={{ opacity: st.shade }} />
              </article>
            </div>
          );
        })}
      </div>

      <div className="mt-[clamp(1.5rem,3vw,2.5rem)] flex items-center justify-center gap-6">
        <button type="button" onClick={() => ctrl.current?.step(-1)} aria-label="Previous member" className="note-arrow">
          ←
        </button>
        <p aria-live="polite" className="min-w-[5.5rem] text-center text-[0.8rem] font-medium tracking-[0.24em] text-ivory/70 tabular-nums">
          <span className="text-champagne">{pad(active + 1)}</span> / {pad(N)}
          <span className="sr-only">: {members[active].name}, {members[active].role}</span>
        </p>
        <button type="button" onClick={() => ctrl.current?.step(1)} aria-label="Next member" className="note-arrow">
          →
        </button>
      </div>

      {/* jump straight to anyone, so a growing team never means clicking through every note */}
      <ul aria-label="All members" className="mx-auto mt-[clamp(2rem,4vw,3rem)] grid max-w-[60rem] gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m, i) => (
          <li key={m.name}>
            <button
              type="button"
              aria-current={i === active ? "true" : undefined}
              onClick={() => ctrl.current?.step(wrap(i - active))}
              className="member-index-item"
            >
              <span className="tabular-nums text-antique">{pad(i + 1)}</span>
              <span className="flex flex-col">
                <span className="font-display text-[1.05rem] font-semibold tracking-[-0.01em] text-ivory">{m.name}</span>
                <span className="text-[0.78rem] text-ivory/55">{m.role}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
