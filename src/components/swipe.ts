// Ignore tap jitter, but accept a short, quick flick as well as a slow pull.
export function swipeStep(dx: number, duration: number, width: number) {
  const threshold = Math.min(48, width * 0.14);
  return Math.abs(dx) >= threshold || (Math.abs(dx) >= 16 && Math.abs(dx) > duration * 0.35)
    ? -Math.sign(dx)
    : 0;
}

// Integrate both carousels in card units so the easing is independent of screen size.
export function advanceCard(pos: number, velocity: number, target: number, dt: number) {
  for (let t = Math.min(dt, 0.25); t > 0; t -= 1 / 120) {
    const h = Math.min(t, 1 / 120);
    velocity += ((target - pos) * 170 - velocity * 24) * h;
    pos += velocity * h;
  }
  return { pos, velocity };
}
