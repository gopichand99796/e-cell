import { swipeStep } from "./swipe";

// Banknote carousel motion: one continuous position driven by a spring in requestAnimationFrame,
// written straight to the DOM so dragging and settling never wait on React renders.

// signed distance from the centre, wrapped so the ring has no ends: -3.5..3.5 for seven notes
const wrap = (o: number, n: number) => ((((o + n / 2) % n) + n) % n) - n / 2;

// guilloche rosette: phase-shifted wavy rings woven into a fine lattice, drawn once as an SVG data URI
export const rosette = (() => {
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

// spread: how far each neighbour sits from the centre, in % of a note's width
export function slotStyle(o: number, spread = 55) {
  const a = Math.abs(o);
  return {
    transform: `translateX(calc(-50% + ${o * spread}%)) translateZ(${-a * 230}px) rotateY(${-Math.max(-2, Math.min(2, o)) * 22}deg) scale(${1 - Math.min(a, 3) * 0.05})`,
    opacity: a > 2.6 ? 0 : 1 - Math.max(0, a - 1) * 0.4,
    zIndex: 100 - Math.round(a * 10),
    shade: Math.min(a, 2) * 0.25,
  };
}

export function createNoteCarousel(
  stage: HTMLElement,
  { reducedMotion, onChange, spread }: { reducedMotion: boolean; onChange: (i: number, bounded: boolean) => void; spread?: number },
) {
  const slots = [...stage.querySelectorAll<HTMLElement>(".note-slot")];
  const shades = slots.map((s) => s.querySelector<HTMLElement>(".note-shade"));
  const N = slots.length;
  // A phone swipe should never bring the opposite end of the list into view.
  const mobile = matchMedia("(max-width: 960px), (any-pointer: coarse)");
  let bounded = mobile.matches;
  const limit = (value: number) => bounded ? Math.max(0, Math.min(N - 1, value)) : value;
  let pos = 0;
  let target = 0;
  let vel = 0;
  let lean = 0; // small cursor-driven offset, never navigates by itself
  let leanTarget = 0;
  let active = 0;
  let front = -1;
  let raf = 0;
  let last = 0;
  let lastInput = 0;
  let hovering = false;
  let drag: { x: number; y: number; start: number; moved: boolean; id: number; time: number; spacing: number; origin: number } | null =
    null;

  const mod = (i: number) => ((i % N) + N) % N;

  const render = () => {
    const p = pos + lean;
    slots.forEach((s, i) => {
      const o = bounded ? i - p : wrap(i - p, N);
      if (Math.abs(o) > 2.6 && s.style.opacity === "0") return;
      const st = slotStyle(o, spread);
      s.style.transform = st.transform;
      s.style.opacity = String(st.opacity);
      s.style.zIndex = String(st.zIndex);
      const offset = String(Math.round(o));
      if (s.dataset.offset !== offset) s.dataset.offset = offset;
      if (shades[i]) shades[i]!.style.opacity = String(st.shade);
    });
    const a = mod(limit(Math.round(pos)));
    if (a !== active) {
      active = a;
      onChange(a, bounded);
    }
    const f = drag?.moved ? -1 : active;
    if (f !== front) {
      front = f;
      slots.forEach((s, i) => {
        s.classList.toggle("is-front", i === f);
        s.setAttribute("aria-hidden", String(i !== active));
      });
    }
  };

  const tick = (now: number) => {
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.25);
    last = now;
    if (!drag?.moved) {
      // near-critically damped spring: quick, no visible bounce; small substeps keep it stable on slow frames
      for (let t = dt; t > 0; t -= 1 / 120) {
        const h = Math.min(t, 1 / 120);
        vel += ((target - pos) * 170 - vel * 24) * h;
        pos += vel * h;
      }
    }
    lean += (leanTarget - lean) * (1 - Math.exp(-dt * 8));
    render();
    const settled =
      !drag && Math.abs(target - pos) < 5e-4 && Math.abs(vel) < 5e-3 && Math.abs(leanTarget - lean) < 5e-4;
    if (settled) {
      pos = target;
      vel = 0;
      lean = leanTarget;
      render();
      raf = 0;
    } else raf = requestAnimationFrame(tick);
  };
  const kick = () => {
    if (reducedMotion && !drag) {
      pos = target;
      vel = 0;
      render();
      return;
    }
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  const step = (n: number, fromUser = true) => {
    if (fromUser) lastInput = Date.now();
    target = limit(Math.round(target) + n);
    kick();
  };

  const tilt = (x: string, y: string) => {
    stage.style.setProperty("--tilt-x", x);
    stage.style.setProperty("--tilt-y", y);
  };

  const onDown = (e: PointerEvent) => {
    if (drag || !e.isPrimary || e.button !== 0 || (e.target as Element).closest("button, a")) return;
    lastInput = Date.now();
    drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp,
      start: pos, origin: target, moved: false, spacing: slots[0].offsetWidth * 0.8,
    };
    stage.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (drag) {
      if (drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        const dy = e.clientY - drag.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.moved = true;
        drag.start = pos;
        vel = 0;
        leanTarget = 0;
        stage.classList.add("is-dragging");
        tilt("0deg", "0deg");
      }
      const next = drag.start - Math.max(-1, Math.min(1, dx / drag.spacing));
      // Give a small amount of resistance at each end, then spring back.
      const edge = limit(next);
      pos = edge + (next - edge) * 0.1;
      lastInput = Date.now();
      kick();
      return;
    }
    if (e.pointerType !== "mouse" || reducedMotion) return;
    const r = stage.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    // dead zone in the middle so a resting hand doesn't jitter the notes
    leanTarget = Math.sign(nx) * Math.max(0, Math.abs(nx) - 0.15) * 0.22;
    tilt(`${nx * 5}deg`, `${((e.clientY - r.top) / r.height - 0.5) * -8}deg`);
    kick();
  };
  const onUp = (e: PointerEvent) => {
    const d = drag;
    if (!d || d.id !== e.pointerId) return;
    drag = null;
    stage.classList.remove("is-dragging");
    const cancelled = e.type !== "pointerup";
    if (d.moved) {
      const step = cancelled ? 0 : swipeStep(e.clientX - d.x, e.timeStamp - d.time, d.spacing);
      target = limit(d.origin + step);
      vel = 0;
      lastInput = Date.now();
      front = -2; // restore the front note's state on the next frame
      kick();
      return;
    }
    if (cancelled) return;
    // side notes sit behind the stage plane for hit testing, so look through it
    const card = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map((el) => el.closest<HTMLElement>("[data-offset]"))
      .find(Boolean);
    if (card && stage.contains(card) && card.dataset.offset !== "0") {
      target = Math.round(pos);
      step(Number(card.dataset.offset));
    }
  };
  const onLeave = () => {
    hovering = false;
    leanTarget = 0;
    tilt("0deg", "0deg");
    kick();
  };
  const onEnter = () => (hovering = true);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    step(e.key === "ArrowRight" ? 1 : -1);
  };

  const syncBounds = () => {
    bounded = mobile.matches;
    drag = null;
    stage.classList.remove("is-dragging");
    pos = target = active;
    vel = lean = leanTarget = 0;
    onChange(active, bounded);
    render();
  };
  mobile.addEventListener("change", syncBounds);
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("lostpointercapture", onUp);
  stage.addEventListener("pointerenter", onEnter);
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("keydown", onKey);

  // slow autoplay; waits while hovered, focused or recently used, and never runs with reduced motion
  const auto = reducedMotion
    ? 0
    : window.setInterval(() => {
        if (bounded || hovering || drag || stage.contains(document.activeElement) || Date.now() - lastInput < 10000) return;
        const r = stage.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        step(1, false);
      }, 6500);

  syncBounds();

  return {
    step,
    dispose() {
      cancelAnimationFrame(raf);
      clearInterval(auto);
      mobile.removeEventListener("change", syncBounds);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("lostpointercapture", onUp);
      stage.removeEventListener("pointerenter", onEnter);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("keydown", onKey);
    },
  };
}
