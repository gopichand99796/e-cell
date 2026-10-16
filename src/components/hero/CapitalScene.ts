import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Options = { reducedMotion: boolean; onFirstFrame?: () => void };
type Body = {
  t: number; // position along the stream, 0..1
  speed: number;
  offset: THREE.Vector3; // lane offset around the stream's spine
  wobble: number;
  spin: THREE.Vector3;
  phase: THREE.Vector3;
  scale: number;
};

const CHAMPAGNE = new THREE.Color("#e7c58d");
const ANTIQUE = new THREE.Color("#b68a4a");
const BRONZE = new THREE.Color("#79552d");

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
  const texture = pmrem.fromScene(env, 0.035).texture;
  pmrem.dispose();
  env.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return texture;
}

/** The stream's spine. Ends are off-screen (near) or lost in fog (far), so wrap-around is invisible. */
function streamCurve(aspect: number) {
  const pts = aspect >= 1
    ? [[7.8, -5.2, 5], [3.9, -1.7, 2], [2.7, 0.5, -1], [3.5, 2.3, -5], [0.4, 3.6, -12], [-6, 2.4, -24]]
    : [[4, -1, 5], [1.8, 0.9, 2], [-0.6, 2, -1], [-1.4, 3.4, -5], [0.8, 4.6, -12], [4, 3.6, -24]]; // S-curve across the top
  return new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
}

export function createCapitalScene(canvas: HTMLCanvasElement, { reducedMotion, onFirstFrame }: Options) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null; // no WebGL: caller shows the CSS fallback
  }

  const host = canvas.parentElement!;
  const small = () => host.clientWidth < 768;
  const mobile = small();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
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
    metalness: 1,
    roughness: 0.27,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.15,
  });

  const counts = mobile ? { coins: 20, rupees: 6, dust: 140 } : { coins: 44, rupees: 13, dust: 320 };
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
        t: (i + Math.random() * 0.8) / n, // evenly seeded along the stream, no clumps
        speed: rand(0.008, 0.016),
        offset: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.2, 1.5)),
        wobble: rand(0, Math.PI * 2),
        spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-0.5, 0.5)).multiplyScalar(spin),
        phase: new THREE.Vector3(rand(0, 6), rand(0, 6), rand(0, 6)),
        scale: rand(...scale),
      };
    });
  const coinBodies = makeBodies(coins, counts.coins, [0.26, 0.5], 1.1);
  const rupeeBodies = makeBodies(rupees, counts.rupees, [0.45, 0.78], 0.55);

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
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    curve = streamCurve(camera.aspect);
    // pull the camera back on narrow screens so the stream is not cropped
    camera.fov = camera.aspect < 1 ? 48 : 35;
    camera.updateProjectionMatrix();
  };
  resize();

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3();
  const place = (mesh: THREE.InstancedMesh, bodies: Body[], time: number, dt: number) => {
    bodies.forEach((b, i) => {
      b.t = (b.t + b.speed * dt) % 1;
      curve.getPointAt(b.t, p);
      const breathe = Math.sin(time * 0.6 + b.wobble);
      p.addScaledVector(b.offset, 1 + 0.18 * breathe);
      p.y += 0.12 * Math.sin(time * 0.9 + b.wobble);
      e.set(b.phase.x + time * b.spin.x, b.phase.y + time * b.spin.y, b.phase.z + time * b.spin.z);
      // grow in from the far end so nothing pops into view
      const grow = THREE.MathUtils.smoothstep(1 - b.t, 0, 0.08);
      mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s.setScalar(b.scale * grow)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  const pointer = { x: 0, y: 0 };
  const onPointer = (ev: PointerEvent) => {
    pointer.x = (ev.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (ev.clientY / window.innerHeight) * 2 - 1;
  };

  let raf = 0, last = performance.now(), time = 0, visible = true, first = true;
  const frame = (now: number) => {
    // rAF timestamps can predate `last` right after start(); a negative dt would push t below 0
    const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.05);
    last = now;
    time += dt;
    place(coins, coinBodies, time, dt);
    place(rupees, rupeeBodies, time, dt);
    dust.rotation.y = time * 0.006;
    // gentle parallax: camera eases toward the pointer, always looking at the stream
    camera.position.x += (pointer.x * 0.7 - camera.position.x) * 0.04;
    camera.position.y += (-pointer.y * 0.45 - camera.position.y) * 0.04;
    camera.lookAt(0, 0.4, 0);
    // slow drift in the light so reflections keep moving across the metal
    rim.position.set(5 + Math.sin(time * 0.25) * 1.5, 1 + Math.cos(time * 0.2) * 1.2, 1);
    key.intensity = 2.2 + Math.sin(time * 0.35) * 0.25;
    renderer.render(scene, camera);
    if (first) {
      first = false;
      onFirstFrame?.();
    }
    if (!reducedMotion && visible) raf = requestAnimationFrame(frame);
  };

  const start = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !reducedMotion) start();
  });
  const ro = new ResizeObserver(() => {
    resize();
    if (reducedMotion) start(); // re-render the still frame at the new size
  });
  io.observe(host);
  ro.observe(host);
  if (!reducedMotion) window.addEventListener("pointermove", onPointer, { passive: true });
  // reduced motion: one composed still frame, mid-flow
  if (reducedMotion) time = 12;
  start();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      [coinGeo, rupeeGeo, dustGeo].forEach((g) => g.dispose());
      [material, dustMat].forEach((mt) => mt.dispose());
      coins.dispose();
      rupees.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
