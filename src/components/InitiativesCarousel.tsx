"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { rosette } from "./noteCarousel";
import { initiatives, type Initiative } from "@/content/ecell";
import "./corridor.css";

const count = initiatives.length;
const pad = (n: number) => String(n).padStart(2, "0");
const camera = {
  screensPerStop: .87, perspective: .54, spacing: .79,
  offset: .175, height: .44, angle: 48, near: .86,
};
// Offset the upper and lower rows so the six lanes pass at different times.
const rows = [
  { level: 0, phase: 0 },
  { level: -1, phase: 2.67 },
  { level: 1, phase: -2.67 },
];
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function Banknote({ item, number }: { item: Initiative; number: string }) {
  return (
    <span className="note" aria-hidden>
      <span className="note-photo">
        <Image src={item.image} alt="" fill sizes="(max-width: 760px) 86vw, 36vw" draggable={false} />
      </span>
      <span className="note-panel">
        <span className="flex items-start justify-between">
          <span className="note-issuer">E-Cell · NIT Trichy</span>
          <span className="note-denom">{number}</span>
        </span>
        <span className="note-name">{item.name}</span>
        <span className="flex items-end justify-between">
          <span>
            <span className="note-promise">Backed by ideas</span>
            <span className="note-serial">EC {number} · NITT · 2005</span>
          </span>
          <span className="note-seal">₹</span>
        </span>
      </span>
      <span className="note-microprint">{"ENTREPRENEURSHIP CELL · NIT TIRUCHIRAPPALLI · ".repeat(6)}</span>
    </span>
  );
}

function Description({ item }: { item: Initiative }) {
  return (
    <>
      <h3 className="font-display">{item.name}</h3>
      {item.body.slice(0,2).map(text => <p key={text}>{text}</p>)}
      {item.points && <ul>{item.points.map(point => <li key={point}>{point}</li>)}</ul>}
      {item.body.slice(2).map(text => <p key={text}>{text}</p>)}
    </>
  );
}

export default function InitiativesCarousel() {
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  function showCard(index: number) {
    const track = list.current!;
    track.scrollTo({
      left: index * (track.clientWidth + parseFloat(getComputedStyle(track).columnGap)),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  useEffect(() => {
    const root = section.current!;
    const track = list.current!;
    function syncCard() {
      if (track.scrollWidth <= track.clientWidth) return;
      const progress = clamp(track.scrollLeft / (track.scrollWidth - track.clientWidth));
      setActive(Math.round(progress * (count - 1)));
    }
    const stage = root.querySelector<HTMLElement>(".corridor-stage")!;
    const column = root.querySelector<HTMLElement>(".corridor-column")!;
    const notes = Array.from(root.querySelectorAll<HTMLDivElement>(".corridor-note"));
    const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-width: 761px) and (min-height: 620px)");
    let frame = 0, last = -1, range = 0, width = 0, height = 0;
    let enabled = false;
    let inView = true;

    function draw() {
      frame = 0;
      if (!enabled) return;
      const top = root.getBoundingClientRect().top;
      const travel = clamp(-top / range) * (count - 1);
      const index = Math.round(travel);
      if (index !== last) {
        last = index;
        setActive(index);
      }
      // Recycle only outside the visible depth range. Perspective accelerates
      // the near notes, and the final outward bend carries them off screen.
      notes.forEach((note, i) => {
        const { level, phase } = rows[i % rows.length];
        const origin = Math.floor(i / rows.length) + phase;
        const cycle = Math.ceil((travel - origin - camera.near) / count);
        const step = origin + cycle * count;
        const distance = step - travel;
        const side = Math.abs(Math.round(step) % 2) ? 1 : -1;
        const approach = clamp(-distance / camera.near);
        const depth = -distance * camera.spacing * width * camera.perspective;
        const x = side * width * (camera.offset + .19 * approach ** 2);
        const y = level * height * camera.height;
        const fade = clamp((distance + camera.near) / .52) * clamp((count - camera.near - distance) / 1.5);
        const wall = note.parentElement!;
        const direction = side < 0 ? "left" : "right";
        if (wall.dataset.side !== direction) wall.dataset.side = direction;
        wall.style.zIndex = String(45 - Math.round(step * 3));
        note.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${depth}px) rotateY(${-side * camera.angle}deg) rotateX(${level * 4}deg)`;
        note.style.opacity = String(fade * fade * (3 - 2 * fade) * (1 - .126 * Math.max(distance, 0)));
      });
    }
    function schedule() {
      if (enabled && inView && !frame) frame = requestAnimationFrame(draw);
    }
    function measure() {
      root.toggleAttribute("data-travel", motion.matches);
      const inset = parseFloat(getComputedStyle(stage).paddingTop);
      enabled = motion.matches && column.offsetHeight <= stage.clientHeight - inset - 24;
      root.toggleAttribute("data-travel", enabled);
      for (const note of notes) {
        if (!enabled) {
          note.style.removeProperty("transform");
          note.style.removeProperty("opacity");
        }
      }
      if (!enabled) {
        last = -1;
        syncCard();
        return;
      }
      width = stage.clientWidth;
      height = stage.clientHeight;
      range = root.offsetHeight - height;
      draw();
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      root.toggleAttribute("data-in-view", inView);
      if (inView) schedule();
    }, { rootMargin: "160px" });
    observer.observe(root);
    track.addEventListener("scroll", syncCard, { passive: true });
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    motion.addEventListener("change", measure);
    let live = true;
    document.fonts.ready.then(() => { if (live) measure(); });
    return () => {
      live = false;
      observer.disconnect();
      track.removeEventListener("scroll", syncCard);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      motion.removeEventListener("change", measure);
    };
  }, []);

  return (
    <section id="events" ref={section} className="corridor" aria-labelledby="events-title"
      style={{ "--rosette": rosette, "--lens": camera.perspective * 100 + "vw",
        "--travel": (count - 1) * camera.screensPerStop * 100 + "svh" } as CSSProperties}>
      <div className="corridor-stage">
        <div className="campus-bg campus-library" aria-hidden />
        <div className="corridor-column">
          <h2 id="events-title">Initiatives</h2>
          <div className="corridor-progress" aria-live="polite">
            {pad(active + 1)} <span>/ {pad(count)}</span>
            <span className="sr-only">{initiatives[active].name}</span>
          </div>
          <div className="corridor-pages" role="group" aria-label="Choose an initiative">
            <span>Swipe ↔</span>
            {initiatives.map((item, i) => (
              <button key={item.name} type="button" aria-label={item.name}
                aria-current={active === i ? "true" : undefined}
                onClick={() => showCard(i)} />
            ))}
          </div>
          <div className="corridor-list" ref={list}>
            {initiatives.map((item, i) => (
              <article key={item.name} data-active={active === i}>
                {rows.map(({ level }) => (
                  <div className="corridor-wall" key={level} aria-hidden>
                    <div className="corridor-note">
                      <Banknote item={item} number={pad(i + 1)} />
                    </div>
                  </div>
                ))}
                <div className="corridor-text"><Description item={item} /></div>
              </article>
            ))}
          </div>
        </div>
        <div className="corridor-controls">
          <a
            className="corridor-skip"
            href="#speakers"
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              // Skip the pinned sequence immediately, retaining native fragment navigation.
              document.getElementById("speakers")?.scrollIntoView({ behavior: "instant" });
            }}
          >
            Skip initiatives
            <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="m3 3 5 5 5-5M3 8l5 5 5-5" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
