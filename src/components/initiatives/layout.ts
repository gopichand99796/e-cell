export type Box = { x: number; y: number; w: number; h: number };
export type OrbitAnchor = {
  x: number;
  y: number;
  radius: number;
  lift: number;
  shrink: number;
  limit: number;
};

// Work in the orbital plane's projected major/minor axes. At conjunctions
// the miniatures can float above/below their tracks, never sliding radially.
export function separate(points: OrbitAnchor[], dt: number) {
  const lifts = points.map((p) => p.lift * Math.exp(-dt * 4));
  const sizes = points.map(() => 1);
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < points.length; i++)
      for (let j = 0; j < i; j++) {
        const a = points[i],
          b = points[j];
        const dx = a.x - b.x,
          dy = a.y + lifts[i] - b.y - lifts[j];
        const gap = a.radius + b.radius;
        if (Math.abs(dx) >= gap || Math.abs(dy) >= gap) continue;
        const shortfall = Math.sqrt(gap * gap - dx * dx) - Math.abs(dy);
        if (shortfall <= 0) continue;
        const sign = dy >= 0 ? 1 : -1;
        const squeeze = Math.min(0.21, (shortfall / gap) * 0.46);
        sizes[i] = Math.min(sizes[i], 1 - squeeze);
        if (j) sizes[j] = Math.min(sizes[j], 1 - squeeze);
        const move = (shortfall - squeeze * (a.radius + (j ? b.radius : 0))) * sign;
        lifts[i] = clamp(lifts[i] + move * (j ? 0.5 : 1), -a.limit, a.limit);
        if (j) lifts[j] = clamp(lifts[j] - move * 0.5, -b.limit, b.limit);
      }
  }
  const f = dt ? 1 - Math.exp(-dt * 18) : 1;
  points.forEach((p, i) => {
    p.lift += (lifts[i] - p.lift) * f;
    p.shrink += (sizes[i] - p.shrink) * f;
  });
}
export function intersects(a: Box, b: Box, pad = 3) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w + pad * 2 && Math.abs(a.y - b.y) * 2 < a.h + b.h + pad * 2;
}
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// Place text independently of the hit area over the sculpture. Keep the
// previous offset when possible so neighbouring labels don't swap sides.
export function layout(
  width: number,
  height: number,
  objects: Box[],
  labels: Box[],
  previous: Box[],
  priority: number,
  dt: number,
) {
  const occupied = [...objects];
  const result: Box[] = [];
  const order = labels.map((_, i) => i).sort((a, b) => (a === priority ? -1 : b === priority ? 1 : 0));
  for (const i of order) {
    const o = objects[i],
      { w, h } = labels[i];
    const old = previous[i];
    const x = clamp(o.x, w / 2 + 3, width - w / 2 - 3);
    const y = o.y + (o.h + h) / 2 + 5;
    let best = Infinity,
      choice = { x, y, w, h };
    function consider(cx: number, cy: number) {
      const candidate = {
        x: clamp(cx, w / 2 + 3, width - w / 2 - 3),
        y: clamp(cy, h / 2 + 3, height - h / 2 - 3),
        w,
        h,
      };
      const cost =
        Math.hypot(candidate.x - x, candidate.y - y) * 0.48 +
        Math.max(0, Math.hypot(candidate.x - o.x, candidate.y - o.y) - (o.h + h) / 2 - 5) * 0.72 +
        (old?.w ? Math.min(50, Math.hypot(candidate.x - old.x, candidate.y - old.y)) * 0.38 : 0);
      if (cost >= best || occupied.some((b) => intersects(b, candidate))) return;
      let penalty = 0;
      for (const a of [0.32, 0.52, 0.74]) {
        const sample = { x: o.x + (candidate.x - o.x) * a, y: o.y + (candidate.y - o.y) * a, w: 1, h: 1 };
        if (occupied.some((b) => b !== o && intersects(sample, b, 1))) penalty += 70;
      }
      if (cost + penalty >= best) return;
      best = cost + penalty;
      choice = candidate;
    }
    consider(x, y);
    if (best > 5) {
      consider(o.x, o.y - (o.h + h) / 2 - 5);
      for (const side of [-1, 1]) consider(o.x + side * ((o.w + w) / 2 + 6), o.y);
      for (let d = 1; d <= 16 && best > d * 10 - 12; d++) {
        for (let j = 0; j < 16; j++) {
          const a = (j * Math.PI) / 8;
          consider(x + Math.cos(a) * d * 12, y + Math.sin(a) * d * 12);
        }
      }
    }
    if (!Number.isFinite(best)) {
      for (let row = h / 2; row < height; row += 8)
        for (let col = w / 2; col < width; col += 12) consider(col, row);
    }
    if (old?.w && dt > 0) {
      const f = 1 - Math.exp(-dt * 28);
      const next = { x: old.x + (choice.x - old.x) * f, y: old.y + (choice.y - old.y) * f, w, h };
      if (next.x + w / 2 < width && next.y + h / 2 < height && !occupied.some((b) => intersects(b, next, 1)))
        choice = next;
    }
    occupied.push(choice);
    result[i] = choice;
  }
  return result;
}
