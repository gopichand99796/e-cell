"use client";

import { useRef, useState, type PointerEvent } from "react";
import { speakers } from "@/content/speakers";
import { swipeStep } from "./swipe";
import "./speakers.css";

const faces = ["rotateY(0deg)", "rotateY(90deg)", "rotateY(180deg)", "rotateY(-90deg)", "rotateX(90deg)", "rotateX(-90deg)"];
const initial = { pitch: -15, yaw: -23 };
const slots = Array.from({ length: 9 }, (_, i) => i);

export default function Speakers() {
  const [selected, select] = useState<number | null>(null);
  const active = selected === null ? null : speakers[selected];
  const cube = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const angles = useRef(initial);
  const gesture = useRef({ id: -1, width: 0, time: 0, x: 0, y: 0, moved: false, ...initial });

  function rotate(pitch: number, yaw: number) {
    const node = cube.current;
    if (!node) return;
    const tilt = Math.max(-90, Math.min(90, pitch));
    angles.current = { pitch: tilt, yaw };
    node.style.transform = `rotateX(${tilt}deg) rotateY(${yaw}deg)`;
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    gesture.current = { id: event.pointerId, width: event.currentTarget.clientWidth, time: event.timeStamp, x: event.clientX, y: event.clientY, moved: false, ...angles.current };
    // Keep taps on the original portrait even if the pointer leaves it while rotating.
    (event.target as Element).setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "true";
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (g.id !== event.pointerId) return;
    const dx = event.clientX - g.x;
    const dy = event.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) < 5) return;
    const touch = event.pointerType === "touch";
    if (touch && !g.moved && Math.abs(dy) > Math.abs(dx)) return;
    g.moved = true;
    const speed = 135 / g.width;
    if (touch) {
      rotate(g.pitch, g.yaw + Math.max(-90, Math.min(90, dx * speed)));
      return;
    }
    rotate(g.pitch - dy * speed, g.yaw + dx * speed);
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== gesture.current.id) return;
    const g = gesture.current;
    g.id = -1;
    delete event.currentTarget.dataset.dragging;
    if (g.moved && event.pointerType === "touch") {
      const step = event.type === "pointerup" ? swipeStep(event.clientX - g.x, event.timeStamp - g.time, g.width) : 0;
      rotate(g.pitch, g.yaw - step * 90);
    }
  }

  return (
    <section id="speakers" aria-labelledby="speaker-heading" className="speaker-section"
      onKeyDown={event => {
        if (event.key === "Escape" && active) {
          select(null);
          stage.current?.focus({ preventScroll: true });
        }
      }}>
      <p className="speaker-kicker">Speakers</p>
      <h2 id="speaker-heading" className="font-display text-balance text-[clamp(2.4rem,5.6vw,5rem)] font-semibold leading-[.98] tracking-[-.035em]">
        Visionaries at <span className="text-champagne whitespace-nowrap">E-Cell</span>
      </h2>
      <div className="speaker-layout" data-open={!!active}>
        <div className="speaker-stage" ref={stage} tabIndex={0} role="group"
          aria-label="Speaker cube. Drag or use arrow keys to rotate. Use the speaker list below to choose a profile."
          onKeyDown={event => {
            const { pitch, yaw } = angles.current;
            switch (event.key) {
              case "ArrowRight": rotate(pitch, yaw - 90); break;
              case "ArrowLeft": rotate(pitch, yaw + 90); break;
              case "ArrowUp": rotate(pitch + 45, yaw); break;
              case "ArrowDown": rotate(pitch - 45, yaw); break;
              case "Home": rotate(initial.pitch, initial.yaw); break;
              default: return;
            }
            event.preventDefault();
          }}
          onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
          onLostPointerCapture={end}>
          <div className="speaker-cube" ref={cube}
            style={{ transform: `rotateX(${initial.pitch}deg) rotateY(${initial.yaw}deg)` }}>
            {faces.map((turn, face) => (
              <div className="speaker-face" key={turn} style={{ transform: turn + " translateZ(calc(var(--side) / 2))" }}>
                {slots.map(slot => {
                  const index = (face * 9 + slot) % speakers.length;
                  const person = speakers[index];
                  return (
                    <button type="button" key={slot} tabIndex={-1} aria-label={person.name}
                      title={person.name} aria-pressed={index === selected}
                      onClick={event => {
                        if (event.detail && gesture.current.moved) return;
                        select(index);
                      }}>
                      <span style={person.portrait} />
                      <strong className="speaker-name" data-long={person.name.length > 19}>{person.name}</strong>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        {active && (
          <article className="speaker-profile" aria-live="polite">
            <button type="button" className="speaker-close" aria-label="Close speaker profile"
              onClick={() => { select(null); stage.current?.focus({ preventScroll: true }); }}>×</button>
            <span className="speaker-photo" style={active.portrait} />
            <div>
              <p>{active.event}</p>
              <h3 className="font-display">{active.name}</h3>
              <p>{active.role}</p>
            </div>
          </article>
        )}
      </div>
      <div className="speaker-tools">
        <span>Drag to rotate · Tap a portrait</span>
        <button type="button" className="speaker-tilt" aria-label="Tilt cube up"
          onClick={() => rotate(angles.current.pitch + 45, angles.current.yaw)}>↑</button>
        <button type="button" className="speaker-tilt" aria-label="Tilt cube down"
          onClick={() => rotate(angles.current.pitch - 45, angles.current.yaw)}>↓</button>
        <button type="button" aria-label="Reset cube rotation" title="Reset rotation"
          onClick={() => rotate(initial.pitch, initial.yaw)}>↺</button>
        <select aria-label="Choose a speaker" value={selected ?? ""}
          onChange={e => select(e.target.value === "" ? null : Number(e.target.value))}>
          <option value="">All speakers</option>
          {speakers.map((person, index) => <option key={person.name} value={index}>{person.name}</option>)}
        </select>
      </div>
    </section>
  );
}
