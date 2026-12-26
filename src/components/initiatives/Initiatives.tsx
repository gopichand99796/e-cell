"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { initiatives, type Initiative } from "@/content/ecell";
import type { Playback } from "./config";
import { swipeStep } from "../swipe";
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
  const stride = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; time: number; start: number; index: number; moved: boolean } | null>(null);

  function goTo(index: number) {
    const track = rail.current!;
    track.scrollTo({
      left: Math.max(0, Math.min(initiatives.length - 1, index)) * stride.current,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  useEffect(() => {
    const track = rail.current!;
    const cards = Array.from(track.children) as HTMLElement[];
    let index = 0;
    function measure() {
      stride.current = cards[1].offsetLeft - cards[0].offsetLeft;
      track.style.height = cards[index].offsetHeight + "px";
    }
    function sync() {
      if (!stride.current || drag.current?.moved) return;
      const next = Math.max(0, Math.min(cards.length - 1, Math.round(track.scrollLeft / stride.current)));
      if (index === next) return;
      index = next;
      track.style.height = cards[index].offsetHeight + "px";
      setCurrent(index);
    }
    const observer = new ResizeObserver(measure);
    cards.forEach((card) => observer.observe(card));
    track.addEventListener("scroll", sync, { passive: true });
    measure();
    sync();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", sync);
    };
  }, []);

  function release(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    delete e.currentTarget.dataset.dragging;
    const step = e.type === "pointerup" ? swipeStep(e.clientX - d.x, e.timeStamp - d.time, stride.current) : 0;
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
          if (!e.isPrimary || e.button !== 0) return;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp,
            start: e.currentTarget.scrollLeft, index: current, moved: false };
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
            e.currentTarget.dataset.dragging = "true";
          }
          e.currentTarget.scrollLeft = d.start - dx;
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          goTo(current + (e.key === "ArrowRight" ? 1 : -1));
        }}
      >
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
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          void load();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(node);
    return () => {
      disposed = true;
      observer.disconnect();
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
        <span className="solar-brand" aria-hidden>
          E-Cell
        </span>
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
