// Ordered by the existing content array. Angles increase clockwise on screen.
export const orbits = [
  { model: "trophy", radius: 9.2, period: 96, phase: 75, size: 1.16 },
  { model: "mic", radius: 6.75, period: 62, phase: 24, size: 0.96 },
  { model: "case", radius: 12.6, period: 140, phase: -17, size: 1 },
  { model: "hands", radius: 7.95, period: 78, phase: -60, size: 1.25 },
  { model: "network", radius: 4.2, period: 35, phase: 194, size: 0.86 },
  { model: "rocket", radius: 10.95, period: 116, phase: 208, size: 1.08 },
  { model: "gears", radius: 5.45, period: 48, phase: 130, size: 0.98 },
] as const;
export const cameraSettings = { distance: 94, tilt: 9, elevation: 21, lamp: 65, stars: 55 };
export const timing = {
  stop: 0.38,
  launch: 0.9,
  impact: 2.5,
  reveal: 3,
  open: 3.55,
  back: 1.72,
};
export type Phase = "idle" | "hover" | "charging" | "entry" | "flight" | "impact" | "detail" | "return";
export type Playback = { selected: number; hover: number; paused: boolean; phase: Phase; elapsed: number };
export function smooth(t: number, start: number, end: number) {
  const x = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}
