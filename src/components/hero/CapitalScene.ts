import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { createFlow, lanes } from "./capitalFlow";

import { timing, type prepareEntrance } from "./riseTimeline";

type Options = {
  entrance?: ReturnType<typeof prepareEntrance>;
  reducedMotion: boolean;
};
type Body = {
  start: number; // fractional spacing along the repeating stream
  offset: THREE.Vector3; // lane offset around the stream's spine
  wobble: number;
  spin: THREE.Vector3;
  phase: THREE.Vector3;
  scale: number;
};

const CHAMPAGNE = new THREE.Color("#e7c58d");
const ANTIQUE = new THREE.Color("#b68a4a");
const BRONZE = new THREE.Color("#79552d");
const WHITE = new THREE.Color("#ffffff");

/** ₹ as a single outline (bars, bowl, return stroke and leg), centred in a 0.68 × 1 box. */
function rupeeShape() {
  const cx = -0.02, cy = 0.27, R = 0.23, r = 0.14, L = -0.34, W = 0.34;
  const ang = (y: number, rad: number) => Math.asin((y - cy) / rad);
  const onArc = (y: number, rad: number) => cx + rad * Math.cos(ang(y, rad));
  // x on a leg edge running from (x0, 0.13) down to (x1, -0.5)
  const leg = (x0: number, x1: number, y: number) => x0 + ((0.13 - y) / 0.63) * (x1 - x0);
  const s = new THREE.Shape();
  s.moveTo(L, 0.5).lineTo(W, 0.5).lineTo(W, 0.41).lineTo(onArc(0.41, R), 0.41);
  s.absarc(cx, cy, R, ang(0.41, R), ang(0.28, R), true);
  s.lineTo(W, 0.28).lineTo(W, 0.2).lineTo(onArc(0.2, R), 0.2);
  s.absarc(cx, cy, R, ang(0.2, R), -Math.PI / 2, true);
  s.lineTo(leg(-0.15, 0.3, 0.04), 0.04).lineTo(0.3, -0.5).lineTo(0.09, -0.5);
  s.lineTo(leg(L, 0.09, 0.04), 0.04).lineTo(L, 0.04).lineTo(L, 0.13).lineTo(cx, 0.13);
  s.absarc(cx, cy, r, -Math.PI / 2, ang(0.2, r), false);
  s.lineTo(L, 0.2).lineTo(L, 0.28).lineTo(onArc(0.28, r), 0.28);
  s.absarc(cx, cy, r, ang(0.28, r), Math.PI / 2, false);
  s.lineTo(L, 0.41).closePath();
  return s;
}

function rupeeGeometry(depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(rupeeShape(), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.6,
    bevelSegments: 3,
    curveSegments: 20,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Coin: lathed body with a raised rim, plus an embossed ₹ on both faces. Face normal is +Y. */
function coinGeometry() {
  // bottom-to-top, so the lathe's faces point outward
  const profile = [
    [0, -0.06], [0.78, -0.06], [0.83, -0.095], [0.95, -0.095], [1, -0.07],
    [1, 0.07], [0.95, 0.095], [0.83, 0.095], [0.78, 0.06], [0, 0.06],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.LatheGeometry(profile, 72).toNonIndexed();
  body.deleteAttribute("uv");

  const faces = [1, -1].map((side) => {
    const g = rupeeGeometry(0.035, 0.012);
    g.deleteAttribute("uv");
    g.scale(1.15, 1.15, 1);
    g.rotateX(-Math.PI / 2 * side);
    if (side < 0) g.rotateY(Math.PI); // keep the back-face glyph readable, not mirrored
    g.translate(0, 0.075 * side, 0);
    return g;
  });
  const merged = mergeGeometries([body, ...faces])!;
  [body, ...faces].forEach((g) => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** Dark studio with a few warm softboxes, so metal reflects light instead of a white room. */
function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(20, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0x060606, side: THREE.BackSide }),
  );
  env.add(room);
  const panel = (w: number, h: number, color: string, power: number, pos: number[], look = [0, 0, 0]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.fromArray(pos);
    m.lookAt(new THREE.Vector3().fromArray(look));
    env.add(m);
    return m;
  };
  panel(10, 4, "#fff1dc", 6, [-5, 7, 4]); // key softbox, top left
  panel(7, 2.5, "#ffe9c8", 2.4, [1, 4, 10]); // soft front light so faces turned to camera still glow
  panel(2, 10, "#ffd7a0", 2.4, [8, 0, -2]); // warm strip, right
  panel(6, 1, "#ffffff", 1.2, [0, -7, 6]); // faint floor bounce
  panel(3, 3, "#c9d2ff", 0.35, [-8, -2, -6]); // whisper of cool fill
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(env, 0.035);
  pmrem.dispose();
  env.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return environment;
}

// Compose in viewport coordinates so the entire arc stays beside the wordmark
// on wide screens and above it on phones. Z stores distance from the camera.
function streamCurve(aspect: number) {
  // Travel out of the fog, over the tower and past the lens. The final
  // control point is outside the frame so the loop never snaps into view.
  const points = aspect >= 1
    ? [[-.39, .26, 31], [-.17, .37, 21], [.06, .54, 15], [.29, .49, 12],
      [.39, .15, 10], [.46, -.23, 8], [.69, -.62, 6.5], [.92, -.99, 5], [1.35, -1.65, 4]]
    : [[-1.35, .31, 31], [-.85, .43, 20], [-.37, .56, 15], [.08, .52, 12],
      [.27, .34, 10], [.18, .14, 8], [.56, .02, 7], [1.1, -.03, 5.5], [1.9, -.06, 4]];
  return new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
}

export function createCapitalScene(canvas: HTMLCanvasElement, { reducedMotion, entrance }: Options) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null; // no WebGL: caller shows the CSS fallback
  }

  const host = document.getElementById("hero")!;
  const { state: flow, measure, sample, advance, sections } = createFlow(reducedMotion);
  const tint = new THREE.Color();
  const target = new THREE.Vector3(), turn = new THREE.Quaternion();
  const tan = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  // Match the header's mobile layout, including landscape phones.
  let mobile = host.clientWidth <= 960;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const environment = studioEnvironment(renderer);
  scene.environment = environment.texture;
  scene.fog = new THREE.Fog(0x080909, 11, 33); // far objects sink into the background

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  camera.position.set(0, 0, 10);

  const key = new THREE.DirectionalLight(0xffe6c4, 2.2);
  key.position.set(-4, 6, 6);
  const rim = new THREE.PointLight(0xffc887, 30, 18, 1.6);
  rim.position.set(5, 1, 1);
  scene.add(key, rim, new THREE.AmbientLight(0x2a2016, 0.6));

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, // tinted per instance
    emissive: 0x804010,
    emissiveIntensity: 0,
    metalness: 1,
    roughness: 0.27,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.15,
  });

  const counts = { coins: lanes.length + 28, rupees: 7, dust: mobile ? 140 : 260 };
  const coinGeo = coinGeometry();
  const rupeeGeo = rupeeGeometry(0.14, 0.035);
  const coins = new THREE.InstancedMesh(coinGeo, material, counts.coins);
  const rupees = new THREE.InstancedMesh(rupeeGeo, material, counts.rupees);
  scene.add(coins, rupees);

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  const makeBodies = (mesh: THREE.InstancedMesh, n: number, scale: [number, number], spin: number) =>
    Array.from({ length: n }, (_, i): Body => {
      // mostly champagne/antique, occasionally deep bronze, for tonal variety
      const mix = Math.random();
      const c = mix < 0.55 ? CHAMPAGNE.clone().lerp(ANTIQUE, mix) : ANTIQUE.clone().lerp(BRONZE, (mix - 0.55) * 1.2);
      mesh.setColorAt(i, c);
      return {
        // Reserve the first coin instances for the four gutter animations.
        start: mesh === coins ? Math.max(0, i - lanes.length) / (n - lanes.length) : (i + .375) / n,
        offset: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(.22, .92)),
        wobble: rand(0, Math.PI * 2),
        spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-0.5, 0.5)).multiplyScalar(spin),
        phase: new THREE.Vector3(rand(0, 6), rand(0, 6), rand(0, 6)),
        scale: rand(...scale),
      };
    });
  // Dynamic instance bounds change with scroll and viewport orientation.
  coins.frustumCulled = rupees.frustumCulled = false;
  const coinBodies = makeBodies(coins, counts.coins, [.26, .46], .82);
  const rupeeBodies = makeBodies(rupees, counts.rupees, [.39, .65], .55);

  // Four foreground rupees float at different depths before peeling out to the gutters.
  // Each entry is horizontal and vertical position in camera space, depth and radius.
  const landscape = [[.24, .41, 8, .088], [.63, .17, 7, .093], [.35, -.17, 9, .086], [.69, -.47, 6, .096]];
  const portrait = [[-.54, .5, 8, .095], [.52, .32, 6, .115], [-.28, .10, 9, .072], [.22, .59, 10, .07]];
  const anchors = lanes.map(() => new THREE.Vector3());
  const placeAnchors = () => {
    const layout = camera.aspect < 1 ? portrait : landscape;
    anchors.forEach((anchor, i) => {
      const [x, y, depth, radius] = layout[i];
      const half = depth * tan();
      anchor.set(x * half * camera.aspect, y * half, -depth)
        .applyAxisAngle(new THREE.Vector3(1, 0, 0), Math.atan(.04));
      anchor.z += 10;
      coinBodies[i].scale = 2 * radius * half * Math.min(1, camera.aspect);
    });
  };

  // faint gold dust for atmosphere
  const dustPos = new Float32Array(counts.dust * 3);
  for (let i = 0; i < counts.dust; i++) {
    dustPos.set([rand(-14, 14), rand(-8, 8), rand(-22, 4)], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xe7c58d, size: 0.035, transparent: true, opacity: 0.45,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  let curve = streamCurve(1.7);
  let gutterRatio = 0;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    mobile = w <= 960;
    gutterRatio = Math.min(80 / w, 0.05);
    if (mobile && !entrance?.active) return;
    const ratio = Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.5, Math.sqrt(2400000 / (w * h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    curve = streamCurve(camera.aspect);

    // pull the camera back on narrow screens so the stream is not cropped
    camera.fov = camera.aspect < 1 ? 48 : 35;
    camera.updateProjectionMatrix();
    placeAnchors();
  };
  resize();

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3();
  const place = (mesh: THREE.InstancedMesh, bodies: Body[], time: number) => {
    const split = flow.split;
    mesh.count = split === 1 ? (mesh === coins ? flow.count : 0) : bodies.length;
    for (let i = 0; i < mesh.count; i++) {
      const b = bodies[i];
      if (mesh === coins && i < lanes.length) {
        const phase = time * .48 + b.wobble;
        p.copy(anchors[i]);
        p.y += .095 * Math.sin(phase);
        p.x += .065 * Math.cos(phase);
        e.set(1.34 + .23 * Math.sin(phase + i), .28 * Math.cos(phase), lanes[i].side * .48 + .24 * Math.sin(phase));
        q.setFromEuler(e);
        let radius = b.scale;
        if (split && i < flow.count) {
          const lane = lanes[i];
          const { distance, side } = lane;
          const halfHeight = distance * tan();
          const halfWidth = halfHeight * camera.aspect;
          // Bounded world-space displacement projects to twice the travel at half the depth.
          const wave = Math.sin(flow.phase + i * 1.6);
          const rise = (wave * 1.55 + 0.16 * Math.sin(time * 0.65 + i)) * tan();
          const size = lane.radius * 2 * Math.min(halfWidth, halfHeight);
          const y = (1 - 2 * lane.y) * halfHeight + rise;
          // Expose a rounded arc within the gutter, even on tall displays.
          const inset = Math.min(size * 0.92, 2 * halfWidth * gutterRatio);
          const x = halfWidth + size - inset * (1 + 0.08 * wave);
          target.set(side * x, y, -distance)
            .applyMatrix4(camera.matrixWorld);
          p.lerp(target, split);
          p.y += Math.sin(split * Math.PI) * (i < 2 ? 0.8 : -0.8);
          turn.setFromEuler(e.set(Math.PI / 2 + lane.tilt + 0.09 * Math.sin(time * 0.35 + i),
            -side * (0.31 + 0.22 * wave), lane.tilt * 0.6 + 0.18 * Math.sin(flow.phase + i)));
          q.slerp(turn, split);
          radius = THREE.MathUtils.lerp(radius, size, split);
        } else radius *= 1 - split;
        mesh.setMatrixAt(i, m.compose(p, q, s.setScalar(radius)));
        continue;
      }
      // One clock keeps the spacing intact even while the hero is off screen.
      const progress = (b.start + time / 24) % 1;
      curve.getPoint(progress, p);
      const half = p.z * tan();
      p.set(p.x * half * camera.aspect, (p.y + .04 / tan()) * half, 10 - p.z);
      p.x += (i % 2 ? 1 : -1) * split * 4;
      p.y += Math.sin(split * Math.PI) * 0.5;
      const breathe = Math.sin(time * 0.6 + b.wobble);
      p.addScaledVector(b.offset, Math.min(1, camera.aspect) * (1 + .12 * breathe));
      p.y += 0.12 * Math.sin(time * 0.9 + b.wobble);
      e.set(b.phase.x + time * b.spin.x, b.phase.y + time * b.spin.y, b.phase.z + time * b.spin.z);
      const grow = THREE.MathUtils.smoothstep(progress, 0, .14)
        * (1 - THREE.MathUtils.smoothstep(progress, .94, 1));
      mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s.setScalar(b.scale * Math.min(1, camera.aspect * 1.55) * grow * (1 - split))));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  const pointer = { x: 0, y: 0 };
  const onPointer = (ev: PointerEvent) => {
    if (entrance?.active || flow.curtain || reducedMotion) return;
    pointer.x = (ev.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (ev.clientY / window.innerHeight) * 2 - 1;
  };

  // Reuse the instanced coin buffer, lighting and environment for the opening shot.
  let lean = 0;
  function drawEntrance(elapsed: number, dt: number) {
    const ease = THREE.MathUtils.smoothstep;
    const press = ease(elapsed, 0, timing.burst);
    const reveal = ease(elapsed, timing.burst, timing.settle);
    const flare = press * (1 - reveal);
    const portrait = camera.aspect < 1;
    lean += (Number(entrance?.hover) - lean) * Math.min(1, dt * 8);
    rupees.count = 0;
    dust.visible = elapsed > timing.burst;
    dustMat.opacity = reveal * 0.65;
    key.intensity = 3 + lean + flare * 8;
    material.emissive.setHex(0x835735);
    material.emissiveIntensity = 0.4 + lean * 0.24 + flare * 1.6;
    coins.setColorAt(0, tint.copy(CHAMPAGNE).lerp(WHITE, 0.32));
    if (coins.instanceColor) coins.instanceColor.needsUpdate = true;
    coins.count = elapsed < timing.burst ? 1 : portrait ? 5 : 9;
    for (let i = 0; i < coins.count; i++) {
      const depth = i ? 10 - (i % 4) - reveal : 7 - press;
      const half = depth * tan();
      let radius: number;
      if (!i) {
        const diameter = Math.min(canvas.clientHeight * .24, canvas.clientWidth * .41, 216);
        radius = half * diameter / canvas.clientHeight * (1 + press * .23 + lean * .05)
          * (1 - ease(elapsed, 530, 755));
        p.set(0, half * (-.24 + .012 * Math.sin(time * 1.4)), -depth);
        const tilt = (1 - press) * (1 - lean * .75);
        e.set(Math.PI / 2 - .18 * tilt, (.33 + .11 * Math.sin(time)) * tilt, 0);
      } else {
        const angle = i * 2.4 + .3 + time * .035;
        const outward = ease(elapsed, timing.burst, 1140) + .18 * ease(elapsed, timing.settle, timing.swap);
        const side = i % 2 ? -1 : 1;
        p.set(side * (.69 + .18 * Math.cos(angle)) * half * camera.aspect * outward,
          half * (.76 * Math.sin(angle) * outward - .24 * (1 - reveal)), -depth);
        radius = (.23 + .09 * (i % 4)) * reveal * (portrait ? .55 : 1);
        e.set(1.3 + .55 * Math.sin(angle), angle + elapsed * .00045, angle);
      }
      p.applyMatrix4(camera.matrixWorld);
      coins.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s.setScalar(radius)));
    }
    coins.instanceMatrix.needsUpdate = true;
  }

  let raf = 0, last = performance.now(), time = 0, first = true, dirty = true;
  let moving = false, layoutDirty = true, curtain = -1;
  const frame = (now: number) => {
    raf = 0;
    if (document.hidden) return;
    // After the hero leaves, only slow-moving coins at the edges remain.
    // Scroll and resize still sample immediately at the display refresh rate.
    if (!dirty && !moving && flow.split === 1 && now - last < 1000 / 30 - 1) {
      raf = requestAnimationFrame(frame);
      return;
    }
    if (dirty) {
      dirty = false;
      if (layoutDirty) {
        measure();
        layoutDirty = false;
      }
      sample(canvas.clientWidth, canvas.clientHeight);
    }
    if (curtain !== flow.curtain) {
      curtain = flow.curtain;
      // The curtain covers hero copy and the centre of the scene in lockstep.
      const boundary = (1 - flow.curtain) * 100 + "%";
      const blend = Math.min(flow.curtain * 120, 19) + "%";
      canvas.style.setProperty("--curtain", boundary);
      canvas.style.setProperty("--blend", blend);
      const fade = flow.curtain
        ? `linear-gradient(black calc(${boundary} - ${blend}), transparent ${boundary})`
        : "";
      host.parentElement?.style.setProperty("--hero-fade", fade || "none");
      host.style.clipPath = flow.curtain ? "inset(0 0 " + flow.curtain * 100 + "%)" : "";
    }
    // Keep the curtain in sync on scroll, but stop WebGL after the mobile intro.
    const elapsed = entrance?.started ? now - entrance.started : 0;
    const opening = entrance?.active && elapsed < timing.swap;
    if (mobile && !opening) {
      canvas.style.visibility = "hidden";
      return;
    }
    canvas.style.removeProperty("visibility");
    // rAF timestamps can predate `last` right after start(); a negative dt would push t below 0
    const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.05);
    last = now;
    const opacity = flow.opacity;
    moving = advance(dt, first);
    if (first || opacity !== flow.opacity) canvas.style.opacity = String(flow.opacity);
    if (!reducedMotion) time += dt;
    if (!flow.opacity && !first) return;
    dust.rotation.y = time * 0.006;
    // gentle parallax: camera eases toward the pointer, always looking at the stream
    const follow = 1 - Math.exp(-dt * 2.45);
    camera.position.x += (pointer.x * 0.7 - camera.position.x) * follow;
    camera.position.y += (-pointer.y * 0.45 - camera.position.y) * follow;
    camera.lookAt(0, 0.4, 0);
    camera.updateMatrixWorld();

    dustMat.opacity = 0.45 * (1 - flow.split);
    dust.visible = flow.split < 1;
    // slow drift in the light so reflections keep moving across the metal
    rim.position.set(5 + Math.sin(time * 0.25) * 1.5, 1 + Math.cos(time * 0.2) * 1.2, 1);
    key.intensity = 2.2 + Math.sin(time * 0.35) * 0.25;
    if (opening) {
      drawEntrance(elapsed, dt);
    } else {
      material.emissive.setHex(0x804010);
      material.emissiveIntensity = flow.split * 0.46;
      place(coins, coinBodies, time);
      place(rupees, rupeeBodies, time);
    }
    renderer.render(scene, camera);
    if (first) {
      first = false;
      entrance?.ready();
    }
    if (!reducedMotion && flow.opacity) raf = requestAnimationFrame(frame);
  };

  const start = () => {
    dirty = true;
    if (raf || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const ro = new ResizeObserver(entries => {
    layoutDirty = true;
    if (entries.some(entry => entry.target === canvas)) resize();
    start();
  });
  ro.observe(canvas);
  ro.observe(document.body);
  sections.forEach(section => ro.observe(section));
  window.addEventListener("scroll", start, { passive: true });
  document.addEventListener("visibilitychange", start);
  window.addEventListener("pointermove", onPointer, { passive: true });
  // reduced motion: one composed still frame, mid-flow
  if (reducedMotion) time = 12;
  start();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", start);
      document.removeEventListener("visibilitychange", start);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      host.style.clipPath = "";
      host.parentElement?.style.removeProperty("--hero-fade");
      [coinGeo, rupeeGeo, dustGeo].forEach((g) => g.dispose());
      [material, dustMat].forEach((mt) => mt.dispose());
      coins.dispose();
      rupees.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
