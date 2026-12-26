// Site-wide field of floating gold flakes on one fixed 2D canvas.
// Three depth layers drift, parallax with scroll, and swirl gently around the mouse with inertia.
// The canvas never takes pointer events; it listens on window instead.

type Opts = { reducedMotion: boolean };

const TONES = ["#e7c58d", "#d4b07a", "#b68a4a", "#8f6a3c"]; // champagne → antique → muted bronze
const LAYERS = [
  // share of particles, size px, alpha, drift px/s, scroll parallax, cursor response
  { share: 0.62, size: [0.8, 1.8], alpha: [0.2, 0.5], drift: 5, parallax: 0.08, pull: 0.35, blur: true },
  { share: 0.3, size: [1.5, 2.8], alpha: [0.45, 0.8], drift: 9, parallax: 0.22, pull: 0.75, blur: false },
  { share: 0.08, size: [2.8, 5], alpha: [0.6, 0.95], drift: 14, parallax: 0.45, pull: 1.2, blur: false },
];
// text, controls and images the dust should stay faint over, so it never hurts readability
// Group complex widgets so each portrait and button doesn't need a layout read.
const AVOID = "header, #hero h1, #hero p, #hero a, .about-region, #impact > :not(.campus-bg), #events, #speakers, #members > :not(.campus-bg), footer";

function sprite(color: string, soft: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, soft ? color : "#fff6e4");
  r.addColorStop(soft ? 0.35 : 0.3, color);
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return c;
}

// a small irregular metallic fragment, lit from the top left
function flake(color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const l = g.createLinearGradient(6, 6, 26, 26);
  l.addColorStop(0, "#fff3dc");
  l.addColorStop(0.35, color);
  l.addColorStop(1, "#5a3e20");
  g.fillStyle = l;
  g.beginPath();
  g.moveTo(16, 3);
  g.lineTo(28, 13);
  g.lineTo(21, 29);
  g.lineTo(5, 22);
  g.lineTo(7, 9);
  g.closePath();
  g.fill();
  return c;
}

export function createGoldDust(canvas: HTMLCanvasElement, { reducedMotion }: Opts) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const soft = TONES.map((t) => sprite(t, true));
  const sharp = TONES.map((t) => sprite(t, false));
  const flakes = TONES.map(flake);

  // struct-of-arrays so the frame loop allocates nothing
  let n = 0;
  let X: Float32Array, Y: Float32Array, VX: Float32Array, VY: Float32Array, DX: Float32Array, DY: Float32Array;
  let S: Float32Array, A: Float32Array, PH: Float32Array, SP: Float32Array, ROT: Float32Array, SPIN: Float32Array;
  let L: Uint8Array, T: Uint8Array, MODE: Int8Array;
  let w = 0, h = 0, dpr = 1;

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  const build = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4;
    // dense on large screens, lighter on phones and low-powered devices
    n = Math.round(Math.min(650, (w * h) / (w < 768 ? 2600 : 1900)) * (weak ? 0.6 : 1));
    X = new Float32Array(n); Y = new Float32Array(n); VX = new Float32Array(n); VY = new Float32Array(n);
    DX = new Float32Array(n); DY = new Float32Array(n); S = new Float32Array(n); A = new Float32Array(n);
    PH = new Float32Array(n); SP = new Float32Array(n); ROT = new Float32Array(n); SPIN = new Float32Array(n);
    L = new Uint8Array(n); T = new Uint8Array(n); MODE = new Int8Array(n);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const l = u < LAYERS[0].share ? 0 : u < LAYERS[0].share + LAYERS[1].share ? 1 : 2;
      const cfg = LAYERS[l];
      L[i] = l;
      X[i] = Math.random() * w;
      Y[i] = Math.random() * h;
      const ang = Math.random() * Math.PI * 2; // each flake drifts its own way, slightly upward on average
      const sp = cfg.drift * rnd(0.4, 1);
      VX[i] = Math.cos(ang) * sp;
      VY[i] = Math.sin(ang) * sp - cfg.drift * 0.25;
      S[i] = rnd(cfg.size[0], cfg.size[1]);
      A[i] = rnd(cfg.alpha[0], cfg.alpha[1]);
      if (l === 0 && Math.random() < 0.12) {
        // a few large, dim, out-of-focus motes far away
        S[i] *= 3.5;
        A[i] *= 0.4;
      }
      PH[i] = Math.random() * 1000;
      SP[i] = rnd(0.3, 1.2);
      ROT[i] = Math.random() * Math.PI * 2;
      SPIN[i] = rnd(-0.6, 0.6);
      T[i] = Math.random() < 0.45 ? 0 : Math.floor(Math.random() * TONES.length); // mostly champagne
      MODE[i] = Math.random() < 0.4 ? 1 : -1; // some drawn in, most displaced around the cursor
    }
  };

  // regions to keep faint, refreshed on scroll/resize and a couple of times a second
  const rects: number[] = [];
  let rectsDirty = true;
  let rectsAt = 0;
  const visible = new Set<Element>();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    rectsDirty = true;
    if (reducedMotion) onStillScroll();
  }, { rootMargin: "100px" });
  document.querySelectorAll(AVOID).forEach(el => observer.observe(el));
  const refreshRects = () => {
    rects.length = 0;
    for (const el of visible) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h || r.width === 0) continue;
      rects.push(r.left - 6, r.top - 6, r.right + 6, r.bottom + 6);
    }
  };
  const covered = (x: number, y: number) => {
    for (let k = 0; k < rects.length; k += 4)
      if (x > rects[k] && x < rects[k + 2] && y > rects[k + 1] && y < rects[k + 3]) return true;
    return false;
  };

  // cursor: raw position, smoothed position and smoothed velocity
  let mx = -1e4, my = -1e4, cx = -1e4, cy = -1e4, cvx = 0, cvy = 0, active = 0;
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return; // touch gets the ambient drift only
    if (cx < -1e3) { cx = e.clientX; cy = e.clientY; }
    mx = e.clientX;
    my = e.clientY;
    active = 1;
  };
  const onLeave = () => (active = 0);

  let lastScroll = window.scrollY;
  let scrollDelta = 0;
  const onScroll = () => {
    scrollDelta += window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    rectsDirty = true;
  };
  const onResize = () => {
    // Mobile browser chrome changes height during a scroll. Keep the field stable.
    if (w === window.innerWidth && Math.abs(h - window.innerHeight) < 150) return;
    build();
    rectsDirty = true;
    if (reducedMotion) onStillScroll();
  };

  const R = 170; // cursor influence radius, px
  const R2 = R * R;

  const draw = (t: number, dt: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const sd = scrollDelta;
    scrollDelta = 0;
    const damp = Math.exp(-dt * 1.8); // inertia: displacement fades over a second or so
    // the field only stirs while the cursor moves, so a resting cursor lets the flakes settle
    const energy = Math.min(1, Math.hypot(cvx, cvy) / 400);
    for (let i = 0; i < n; i++) {
      const cfg = LAYERS[L[i]];
      let x = X[i], y = Y[i];
      if (dt > 0) {
        // slow organic wander on top of each flake's own drift
        const ph = PH[i] + t * 0.00011 * SP[i];
        x += (VX[i] + Math.sin(ph * 1.7) * cfg.drift * 0.5) * dt;
        y += (VY[i] + Math.cos(ph * 1.3) * cfg.drift * 0.5) * dt - sd * cfg.parallax;
        const dx = x - cx, dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (active && energy > 0.02 && d2 < R2 && d2 > 1) {
          const d = Math.sqrt(d2);
          const f = (1 - d / R) * cfg.pull * energy;
          // swirl around the cursor, a gentle push or pull, and a little of the cursor's own motion
          DX[i] += ((-dy / d) * 60 + (dx / d) * -MODE[i] * 28) * f * dt * 6 + cvx * f * dt * 1.4;
          DY[i] += ((dx / d) * 60 + (dy / d) * -MODE[i] * 28) * f * dt * 6 + cvy * f * dt * 1.4;
        }
        DX[i] *= damp;
        DY[i] *= damp;
        x += DX[i] * dt;
        y += DY[i] * dt;
        // wrap around the viewport so the field never thins out
        if (x < -10) x += w + 20; else if (x > w + 10) x -= w + 20;
        if (y < -10) y += h + 20; else if (y > h + 10) y -= h + 20;
        X[i] = x;
        Y[i] = y;
        ROT[i] += SPIN[i] * dt;
      }
      // rare, short glints: a sharp peak of a slow sine
      const s = Math.sin(t * 0.0012 * SP[i] + PH[i]);
      const glint = s > 0.97 ? (s - 0.97) * 33 : 0;
      let a = A[i] * (0.75 + 0.25 * Math.sin(t * 0.0007 * SP[i] + PH[i] * 3)) + glint * 0.5;
      if (covered(x, y)) a *= 0.15;
      if (a < 0.02) continue;
      ctx.globalAlpha = a > 1 ? 1 : a;
      const size = S[i];
      if (L[i] === 2) {
        // foreground fragment tumbling in 3D: squash one axis with its rotation, brighter when it faces you
        const c = Math.cos(ROT[i] * 1.3);
        ctx.setTransform(dpr * c, dpr * Math.sin(ROT[i]) * 0.3, -dpr * Math.sin(ROT[i]) * 0.3, dpr, x * dpr, y * dpr);
        ctx.globalAlpha = Math.min(1, a * (0.55 + 0.45 * Math.abs(c)) + glint * 0.4);
        ctx.drawImage(flakes[T[i]], -size, -size, size * 2, size * 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else {
        const img = cfg.blur ? soft[T[i]] : sharp[T[i]];
        const r = cfg.blur ? size * 2.2 : size * 2;
        ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  };

  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    // Slow drift needs fewer updates than input. The entrance covers the field.
    if (document.documentElement.dataset.rise === "playing" ||
        (!scrollDelta && now - last < 1000 / 30 - 1)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    // smooth the cursor so the field follows with weight, and fade its pull when the mouse rests
    const k = 1 - Math.exp(-dt * 10);
    const nx = cx + (mx - cx) * k, ny = cy + (my - cy) * k;
    cvx = cvx * 0.85 + ((nx - cx) / Math.max(dt, 1e-3)) * 0.15;
    cvy = cvy * 0.85 + ((ny - cy) / Math.max(dt, 1e-3)) * 0.15;
    cx = nx;
    cy = ny;
    if (rectsDirty || now - rectsAt > 400) {
      refreshRects();
      rectsDirty = false;
      rectsAt = now;
    }
    draw(now, dt);
    raf = requestAnimationFrame(frame);
  };

  build();
  window.addEventListener("resize", onResize);
  // still field for reduced motion: no drift or cursor response, only redrawn so text stays clear after a scroll
  const still = () => {
    raf = 0;
    refreshRects();
    draw(0, 0);
  };
  const onStillScroll = () => {
    if (!raf) raf = requestAnimationFrame(still);
  };
  if (reducedMotion) {
    still();
    window.addEventListener("scroll", onStillScroll, { passive: true });
  } else {
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(frame);
  }

  return {
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onStillScroll);
    },
  };
}
