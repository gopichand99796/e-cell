"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { initiatives, type Initiative } from "@/content/ecell";
import type { Playback } from "./config";
import { advanceCard, swipeStep } from "../swipe";
import "./initiatives.css";

const cardQuery = "(max-width: 760px), (max-width: 960px) and (pointer: coarse) and (orientation: landscape)";
function subscribeLayout(notify: () => void) {
  const media = matchMedia(cardQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function Description({ item }: { item: Initiative }) {
  return (
    <>
      {item.body.slice(0, 2).map((text) => (
        <p key={text}>{text}</p>
      ))}
      {item.points && (
        <ul>
          {item.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )}
      {item.body.slice(2).map((text) => (
        <p key={text}>{text}</p>
      ))}
    </>
  );
}

function SwipeCards() {
  const rail = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const motion = useRef({ pos: 0, velocity: 0, target: 0, spacing: 1 });
  const drag = useRef<{ id: number; x: number; y: number; time: number; start: number; index: number; moved: boolean } | null>(null);
  const animate = useRef<() => void>(() => {});
  const limit = (index: number) => Math.max(0, Math.min(initiatives.length - 1, index));

  function goTo(index: number) {
    motion.current.target = limit(index);
    animate.current();
  }

  useEffect(() => {
    const viewport = rail.current!;
    const track = viewport.firstElementChild as HTMLElement;
    const cards = Array.from(track.children) as HTMLElement[];
    const state = motion.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let stride = 0, frame = 0, last = 0, active = -1;
    let heights: number[] = [];

    function paint() {
      track.style.transform = `translate3d(${-state.pos * stride}px, 0, 0)`;
      const index = limit(Math.round(state.pos));
      if (index !== active) {
        active = index;
        setCurrent(index);
        viewport.style.height = heights[index] + "px";
      }
    }

    function tick(now: number) {
      frame = 0;
      if (!drag.current?.moved) {
        const dt = Math.max(0, now - last) / 1000;
        Object.assign(state, advanceCard(state.pos, state.velocity, state.target, dt));
        if (reduced.matches || (Math.abs(state.target - state.pos) < 0.0005 && Math.abs(state.velocity) < 0.005)) {
          state.pos = state.target;
          state.velocity = 0;
        } else frame = requestAnimationFrame(tick);
      }
      last = now;
      paint();
    }

    animate.current = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    function measure() {
      const first = cards[0].getBoundingClientRect();
      stride = cards[1].getBoundingClientRect().left - first.left;
      state.spacing = Math.max(1, first.width * 0.8);
      heights = cards.map(card => card.offsetHeight);
      active = -1;
      paint();
    }
    const observer = new ResizeObserver(measure);
    cards.forEach(card => observer.observe(card));
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  function release(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    delete e.currentTarget.dataset.dragging;
    const step = e.type === "pointerup" ? swipeStep(e.clientX - d.x, e.timeStamp - d.time, motion.current.spacing) : 0;
    goTo(d.index + step);
  }
  return (
    <section className="universe mobile-initiatives" aria-labelledby="events-title">
      <h2 id="events-title">Initiatives</h2>
      <div className="initiative-pages" role="group" aria-label="Choose an initiative">
        {initiatives.map((item, i) => (
          <button type="button" key={item.name} aria-label={item.name} aria-current={i === current}
            onClick={() => goTo(i)} />
        ))}
      </div>
      <div
        ref={rail}
        className="initiative-swipes"
        tabIndex={0}
        role="region"
        aria-label="Swipe through initiatives"
        onPointerDown={(e) => {
          if (drag.current || !e.isPrimary || e.button !== 0) return;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp,
            start: motion.current.pos, index: motion.current.target, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.x;
          if (!d.moved) {
            const dy = e.clientY - d.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
            if (Math.abs(dy) > Math.abs(dx)) {
              drag.current = null;
              return;
            }
            d.moved = true;
            d.start = motion.current.pos;
            motion.current.velocity = 0;
            e.currentTarget.dataset.dragging = "true";
          }
          const state = motion.current;
          const next = d.start - Math.max(-1, Math.min(1, dx / state.spacing));
          const edge = limit(next);
          state.pos = edge + (next - edge) * 0.1;
          animate.current();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          goTo(motion.current.target + (e.key === "ArrowRight" ? 1 : -1));
        }}
      >
        <div className="initiative-track">
          {initiatives.map((item, i) => (
            <article key={item.name} aria-label={item.name} data-current={i === current}>
              <div className="initiative-card-photo">
                <Image src={item.image} alt={item.name + " initiative"} fill sizes="88vw" draggable={false} />
              </div>
              <div className="initiative-card-copy">
                <h3>{item.name}</h3>
                <Description item={item} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Initiatives() {
  const mobile = useSyncExternalStore(
    subscribeLayout,
    () => matchMedia(cardQuery).matches,
    () => false,
  );
  // The site header and background animation retain this anchor across resizes.
  return <div id="events">{mobile ? <SwipeCards /> : <OrbitalInitiatives />}</div>;
}

function OrbitalInitiatives() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const play = useRef<Playback>({ selected: -1, hover: -1, paused: false, phase: "idle", elapsed: 0 });
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(-1);
  const [detail, setDetail] = useState(false);
  const [returning, setReturning] = useState(false);
  const item = initiatives[index];
  const opener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const node = stage.current!;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let destroy: (() => void) | undefined;
    const state = play.current;
    function reset() {
      destroy?.();
      destroy = undefined;
      setReady(false);
      if (state.selected >= 0) {
        state.phase = "detail";
        setDetail(true);
        setReturning(false);
      }
    }
    async function load() {
      reset();
      try {
        const { createSystem } = await import("./system");
        if (disposed || destroy) return;
        destroy = createSystem(
          node,
          state,
          media,
          () => {
            setDetail(true);
            requestAnimationFrame(() => back.current?.focus({ preventScroll: true }));
          },
          finish,
          reset,
        );
        setReady(!!destroy);
      } catch (error) {
        console.warn("Using the initiative list", error);
      }
    }
    function finish() {
      setIndex(-1);
      setDetail(false);
      setReturning(false);
      requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
    }
    // Warm a single desktop orbit frame alongside the hero. Mobile swaps
    // out this server-rendered component during hydration and needs no WebGL here.
    if (!matchMedia(cardQuery).matches) void load();
    return () => {
      disposed = true;
      destroy?.();
    };
  }, []);

  function select(i: number, button: HTMLButtonElement) {
    const s = play.current;
    if (s.selected !== -1) return;
    opener.current = button;
    s.selected = i;
    s.elapsed = 0;
    s.hover = -1;
    s.phase = ready ? "charging" : "detail";
    section.current?.focus({ preventScroll: true });
    setIndex(i);
    section.current?.scrollIntoView({ block: "start", behavior: "instant" });
    if (!ready) {
      setDetail(true);
      requestAnimationFrame(() => back.current?.focus({ preventScroll: true }));
    }
  }
  function close() {
    const s = play.current;
    if (s.selected < 0 || s.phase === "return") return;
    section.current?.scrollIntoView({ block: "start", behavior: "instant" });
    setDetail(false);
    if (!ready) {
      s.selected = -1;
      s.phase = "idle";
      setIndex(-1);
      requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
    } else {
      s.elapsed = 0;
      s.phase = "return";
      setReturning(true);
    }
  }
  return (
    <section
      ref={section}
      className="universe"
      aria-labelledby="events-title"
      data-ready={ready}
      data-selected={!!item}
      data-detail={detail}
      data-return={returning}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <h2 id="events-title">Initiatives</h2>
      <div ref={stage} className="solar-stage" role="group" aria-label="Explore initiatives" inert={!!item}>
        <canvas aria-hidden />
        {initiatives.map((entry, i) => (
          <button
            key={entry.name}
            type="button"
            className="solar-object"
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") play.current.hover = i;
            }}
            onPointerLeave={() => {
              if (play.current.hover === i) play.current.hover = -1;
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) play.current.hover = i;
            }}
            onBlur={() => {
              if (play.current.hover === i) play.current.hover = -1;
            }}
            onClick={(e) => select(i, e.currentTarget)}
          >
            <i aria-hidden />
            <span>{entry.name}</span>
          </button>
        ))}
      </div>
      <div className="solar-controls" inert={!!item}>
        {ready && (
          <button
            type="button"
            onClick={() => {
              play.current.paused = !paused;
              setPaused(!paused);
            }}
          >
            <span aria-hidden>{paused ? "▶" : "Ⅱ"}</span>
            {paused ? "Resume" : "Pause"} orbits
          </button>
        )}
        <a href="#speakers">Skip initiatives ↓</a>
      </div>
      {item && (
        <article className="initiative-detail" aria-labelledby="initiative-detail-title" inert={!detail}>
          <button ref={back} className="initiative-back" onClick={close}>
            ← &nbsp; Back to initiatives
          </button>
          <div className="initiative-detail-grid">
            <div className="initiative-detail-photo">
              <Image
                src={item.image}
                alt={item.name + " initiative"}
                fill
                loading="eager"
                sizes="(max-width: 760px) 90vw, 45vw"
              />
            </div>
            <div className="initiative-detail-copy">
              <h3 id="initiative-detail-title">{item.name}</h3>
              <Description item={item} />
            </div>
          </div>
        </article>
      )}
    </section>
  );
}
