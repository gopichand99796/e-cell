import { MathUtils } from "three";

// Radius is a fraction of the shorter viewport dimension. Tablets keep the near pair.
export const lanes = [
  { side: -1, y: 0.32, distance: 5, radius: 0.145, tilt: -0.22 },
  { side: 1, y: 0.68, distance: 5.6, radius: 0.155, tilt: 0.27 },
  { side: -1, y: 0.79, distance: 10, radius: 0.088, tilt: -0.38 },
  { side: 1, y: 0.21, distance: 9, radius: 0.095, tilt: 0.28 },
];

export function createFlow(reduced: boolean) {
  const sections = ["about", "impact", "events", "members", "contact"].map(
    id => document.getElementById(id)!
  );
  const state = { curtain: 0, split: 0, phase: 0, opacity: 1, count: 4 };
  const ease = MathUtils.smoothstep;

  function sample(width: number, height: number) {
    const travel = 1 - sections[0].getBoundingClientRect().top / height;
    const range = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = MathUtils.clamp(window.scrollY / range, 0, 1);
    state.curtain = MathUtils.clamp(travel, 0, 1);
    state.count = width < 600 ? 0 : width < 1024 ? 2 : 4;
    state.split = reduced ? Number(travel >= 0.055) : ease(travel, 0.04, 0.62);
    state.opacity = state.count ? 1 - 0.08 * state.split : 1 - state.split;

    // Continuous travel plus an extra lift as each section enters the viewport.
    state.phase = reduced ? 0 : progress * Math.PI * 2;
    if (!reduced && state.count) {
      for (let i = 1; i < sections.length; i++) {
        state.phase += 1.25 * ease(-sections[i].getBoundingClientRect().top / height, -1, 0);
      }
    }
  }
  return { state, sample, sections };
}
