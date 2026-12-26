"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import { initiatives, type Initiative } from "@/content/ecell";
import "./corridor.css";

const step = (Math.PI * 2) / initiatives.length;
const motionQuery = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (notify: () => void) => {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const getReducedMotion = () => window.matchMedia(motionQuery).matches;
const getServerMotion = () => false;

function position(index: number, rotation: number): CSSProperties {
  const angle = index * step + rotation;
  const x = Math.sin(angle);
  const depth = Math.cos(angle);
  const near = (depth + 1) / 2;
  return {
    left: `${50 + x * 36}%`,
    top: `${50 + depth * 26 + x * 9}%`,
    transform: `translate(-50%, -50%) scale(${.74 + near * .32})`,
    zIndex: Math.round(10 + near * 100),
    "--orbit-near": near,
  } as CSSProperties;
}

function Description({ item }: { item: Initiative }) {
  return (
    <>
      {item.body.slice(0, 2).map(text => <p key={text}>{text}</p>)}
      {item.points && <ul>{item.points.map(point => <li key={point}>{point}</li>)}</ul>}
      {item.body.slice(2).map(text => <p key={text}>{text}</p>)}
    </>
  );
}

export default function InitiativesCarousel() {
  const track = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const scrollAngle = useRef(0);
  const manualOffset = useRef(0);
  const returnScroll = useRef<number | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const returnFocus = useRef<number | null>(null);
  const drag = useRef<{ id: number; x: number; rotation: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeMotion, getReducedMotion, getServerMotion);
  const item = selected === null ? null : initiatives[selected];

  // Map native page scroll to one complete revolution. The sticky shell keeps
  // the ring visible while the track moves past it, in either direction.
  useEffect(() => {
    if (reducedMotion || selected !== null) return;
    const runway = track.current;
    const pinned = shell.current;
    if (!runway || !pinned) return;
    let frame = 0;
    function update() {
      frame = 0;
      const rect = runway!.getBoundingClientRect();
      const travel = runway!.offsetHeight - pinned!.offsetHeight;
      const top = parseFloat(getComputedStyle(pinned!).top) || 0;
      // On short screens the ring stays in normal flow instead of pinning.
      const progress = travel > 1
        ? (top - rect.top) / travel
        : (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      scrollAngle.current = Math.max(0, Math.min(1, progress)) * Math.PI * 2;
      setRotation(scrollAngle.current + manualOffset.current);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(runway);
    observer.observe(pinned);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reducedMotion, selected]);

  // Keep the detail view in the same section; returning restores the scroll
  // position at which the initiative was selected, not the end of the track.
  useLayoutEffect(() => {
    const runway = track.current;
    if (!runway) return;
    const absoluteTop = runway.getBoundingClientRect().top + window.scrollY;
    if (selected !== null) {
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 80;
      window.scrollTo({ top: absoluteTop - header - 16, behavior: "instant" });
      closeButton.current?.focus({ preventScroll: true });
    } else if (returnFocus.current !== null) {
      if (returnScroll.current !== null) {
        window.scrollTo({ top: absoluteTop + returnScroll.current, behavior: "instant" });
      }
      labels.current[returnFocus.current]?.focus({ preventScroll: true });
      returnFocus.current = null;
      returnScroll.current = null;
    }
  }, [selected]);

  function rotate(direction: number) {
    manualOffset.current += step * direction;
    setRotation(scrollAngle.current + manualOffset.current);
  }

  function open(index: number) {
    returnFocus.current = index;
    returnScroll.current = -(track.current?.getBoundingClientRect().top ?? 0);
    setSelected(index);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  return (
    <section id="events" className="initiative-ring" data-expanded={item !== null} aria-labelledby="events-title"
      onKeyDown={event => {
        if (event.key === "Escape" && selected !== null) setSelected(null);
      }}>
      <div className="campus-bg campus-library" aria-hidden />
      <div ref={track} className="initiative-scroll-track">
      <div ref={shell} className="initiative-shell">
        <h2 id="events-title">Initiatives</h2>
        <div hidden={item !== null} className="initiative-browser">
          <div className="initiative-orbit" data-dragging={dragging}
            role="group" aria-label="Rotating initiative ring"
            onPointerLeave={event => {
              if (drag.current && !drag.current.moved) endDrag(event);
            }}
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0) return;
              suppressClick.current = false;
              drag.current = { id: event.pointerId, x: event.clientX, rotation, moved: false };
              // Capture only after movement so taps still activate individual buttons.
            }}
            onPointerMove={event => {
              const gesture = drag.current;
              if (!gesture || gesture.id !== event.pointerId) return;
              if (event.pointerType === "mouse" && event.buttons === 0) {
                endDrag(event);
                return;
              }
              const delta = event.clientX - gesture.x;
              if (!gesture.moved && Math.abs(delta) < 8) return;
              if (!gesture.moved) {
                gesture.moved = true;
                suppressClick.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
                setDragging(true);
              }
              const angle = gesture.rotation + delta * Math.PI * 2 / Math.max(260, event.currentTarget.clientWidth);
              manualOffset.current = angle - scrollAngle.current;
              setRotation(angle);
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onClickCapture={event => {
              if (suppressClick.current && event.detail !== 0) {
                event.preventDefault();
                event.stopPropagation();
                suppressClick.current = false;
              }
            }}
            onKeyDown={event => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                rotate(event.key === "ArrowLeft" ? -1 : 1);
              }
            }}>
            <div className="initiative-orbit-track" aria-hidden />
            <div className="initiative-orbit-center" aria-hidden />
            {initiatives.map((entry, index) => (
              <button type="button" key={entry.name}
                ref={element => { labels.current[index] = element; }}
                className="initiative-orbit-label"
                style={position(index, rotation)}
                aria-expanded={false}
                onClick={() => open(index)}>
                {entry.name}
              </button>
            ))}
          </div>
          <div className="initiative-orbit-controls">
            <button type="button" aria-label="Rotate ring left" onClick={() => rotate(-1)}>←</button>
            <button type="button" aria-label="Rotate ring right" onClick={() => rotate(1)}>→</button>
          </div>
          <p className="initiative-orbit-hint">{reducedMotion ? "Drag to rotate" : "Scroll up or down to rotate"} · Select an initiative to explore</p>
        </div>
        {item && (
          <article className="initiative-detail" aria-labelledby="initiative-detail-title" key={item.name}>
            <button ref={closeButton} type="button" className="initiative-back" onClick={() => setSelected(null)}>
              <span aria-hidden>←</span> Back to initiatives
            </button>
            <div className="initiative-detail-grid">
              <div className="initiative-detail-photo">
                <Image src={item.image} alt={`${item.name} initiative`} fill
                  sizes="(max-width: 760px) 90vw, 45vw" />
              </div>
              <div className="initiative-detail-copy">
                <h3 id="initiative-detail-title">{item.name}</h3>
                <Description item={item} />
              </div>
            </div>
          </article>
        )}
        <div className="initiative-section-footer">
          <a className="initiative-skip" href="#speakers">Skip initiatives <span aria-hidden>↓</span></a>
        </div>
      </div>
      </div>
    </section>
  );
}
