// Ignore tap jitter, but accept a short, quick flick as well as a slow pull.
export function swipeStep(dx: number, duration: number, width: number) {
  const threshold = Math.min(48, width * 0.14);
  return Math.abs(dx) >= threshold || (Math.abs(dx) >= 16 && Math.abs(dx) > duration * 0.35)
    ? -Math.sign(dx)
    : 0;
}
