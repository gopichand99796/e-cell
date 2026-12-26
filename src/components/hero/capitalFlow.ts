import { MathUtils } from "three";

// Radius is a fraction of the shorter viewport dimension. Tablets keep the near pair.
export const lanes = [
  { side: -1, y: 0.32, distance: 5, radius: 0.145, tilt: -0.22 },
  { side: 1, y: 0.68, distance: 5.6, radius: 0.155, tilt: 0.27 },
  { side: -1, y: 0.79, distance: 10, radius: 0.088, tilt: -0.38 },
  { side: 1, y: 0.21, distance: 9, radius: 0.095, tilt: 0.28 },
];

export function createFlow(reduced: boolean) {
  const sections = ["about", "impact", "events", "speakers", "members", "contact"].map(
    id => document.getElementById(id)!
  );
  const state = { curtain: 0, split: 0, phase: 0, opacity: 1, count: 4 };
  const ease = MathUtils.smoothstep;
  let tops: number[] = [];
  let range = 1;
  let split = 0;
  let phase = 0;

  // Only layout changes invalidate the section positions. Scroll just reads the offset.
  function measure() {
    tops = sections.map(section => section.getBoundingClientRect().top + window.scrollY);
    range = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  function sample(width: number, height: number) {
    const y = MathUtils.clamp(window.scrollY, 0, range);
    const travel = 1 - (tops[0] - y) / height;
    state.curtain = MathUtils.clamp(travel, 0, 1);
    state.count = width <= 960 ? 0 : width < 1024 ? 2 : 4;
    split = reduced ? Number(travel >= 0.055) : ease(travel, 0.025, 0.7);
    phase = 0;
    if (!reduced && state.count) {
      phase = y / range * Math.PI * 2;
      for (let i = 1; i < tops.length; i++) {
        phase += ease((y - tops[i]) / height, -1.15, 0.15);
      }
    }
  }

  // Ease only the coins. The mask must track the actual edge of About, even on a fling.
  function advance(dt: number, first: boolean) {
    if (first || reduced || !state.count) {
      state.split = split;
      state.phase = phase;
    } else {
      state.split = MathUtils.damp(state.split, split, 18, dt);
      // Pick the nearest equivalent angle on a long anchor jump.
      const delta = MathUtils.euclideanModulo(phase - state.phase + Math.PI, 2 * Math.PI) - Math.PI;
      state.phase += delta * (1 - Math.exp(-10 * dt));
      if (Math.abs(state.split - split) < 0.001) state.split = split;
      if (Math.abs(delta) < 0.001) state.phase = phase;
    }
    state.opacity = state.count ? 1 - 0.08 * state.split : 1 - state.split;
    return state.split !== split || state.phase !== phase;
  }

  return { state, measure, sample, advance, sections };
}
