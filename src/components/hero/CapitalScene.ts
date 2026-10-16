import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Options = {
  reducedMotion: boolean;
  onFirstFrame?: () => void;
  /** one label element per navigation coin; the scene positions them under their coins */
  navLabels?: HTMLElement[];
  onNavigate?: (index: number) => void;
};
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

export function createCapitalScene(canvas: HTMLCanvasElement, { reducedMotion, onFirstFrame, navLabels = [], onNavigate }: Options) {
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

  // The first coins double as navigation: parked on the visible stretch of the stream, larger and calmer
  const navCount = Math.min(navLabels.length, coinBodies.length);
  const navPos = Array.from({ length: navCount }, () => new THREE.Vector3());
  const navHover = new Array<number>(navCount).fill(0);
  coinBodies.slice(0, navCount).forEach((b) => (b.speed = 0));
  // where the navigation coins hang, in screen space (-1..1), clear of the headline
  const NAV_LANDSCAPE = [[0.2, 0.42], [0.55, 0.22], [0.3, -0.12], [0.6, -0.4]];
  const NAV_PORTRAIT = [[-0.55, 0.42], [-0.12, 0.66], [0.52, 0.56], [0.22, 0.24]];
  const navAnchor = navPos.map(() => new THREE.Vector3());
  const restCam = camera.clone();
  const placeAnchors = () => {
    restCam.copy(camera);
    restCam.position.set(0, 0, 10);
    restCam.lookAt(0, 0.4, 0);
    restCam.updateMatrixWorld();
    const layout = camera.aspect < 1 ? NAV_PORTRAIT : NAV_LANDSCAPE;
    navAnchor.forEach((a, i) => {
      coinBodies[i].scale = camera.aspect < 1 ? 0.32 : 0.46;
      const [x, y] = layout[i % layout.length];
      // 8 units from the camera: in front of most of the stream
      a.set(x, y, 0.5).unproject(restCam).sub(restCam.position).setLength(8).add(restCam.position);
    });
  };
  let hovered = -1;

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
    placeAnchors();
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
      if (mesh === coins && i < navCount) {
        // navigation coins hold their spot and sway face-on, so the ₹ and the target stay readable
        p.copy(navAnchor[i]);
        p.y += 0.06 * Math.sin(time * 0.8 + b.wobble);
        e.set(Math.PI / 2 + 0.3 * Math.sin(time * 0.6 + b.wobble), 0.5 * Math.sin(time * 0.45 + b.wobble), 0);
        navHover[i] += ((i === hovered ? 1 : 0) - navHover[i]) * (reducedMotion ? 1 : Math.min(1, dt * 10));
        mesh.setColorAt(i, CHAMPAGNE.clone().lerp(WHITE, 0.25 * navHover[i]));
        navPos[i].copy(p);
        mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s.setScalar(b.scale * (1 + 0.14 * navHover[i]))));
        return;
      }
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
    if (mesh === coins && navCount && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  // screen position and radius (px, relative to the hero) of a navigation coin
  const v = new THREE.Vector3();
  const onScreen = (i: number) => {
    const h = host.clientHeight;
    v.copy(navPos[i]).project(camera);
    const dist = camera.position.distanceTo(navPos[i]);
    const r = (coinBodies[i].scale * (1 + 0.14 * navHover[i]) * h) / (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    return { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * h, r };
  };
  const pick = (clientX: number, clientY: number) => {
    const rect = host.getBoundingClientRect();
    for (let i = 0; i < navCount; i++) {
      const c = onScreen(i);
      // generous target: coin spins edge-on, and the label below it counts too
      if (Math.hypot(clientX - rect.left - c.x, clientY - rect.top - c.y - c.r * 0.4) < c.r * 1.5) return i;
    }
    return -1;
  };
  const placeLabels = () =>
    navLabels.slice(0, navCount).forEach((el, i) => {
      const c = onScreen(i);
      const x = THREE.MathUtils.clamp(c.x, 64, host.clientWidth - 64); // keep the name on screen
      el.style.transform = `translate3d(${x}px, ${c.y + c.r + 10}px, 0) translateX(-50%)`;
      el.dataset.active = String(i === hovered);
    });

  const pointer = { x: 0, y: 0 };
  const overUi = (ev: Event) => (ev.target as Element | null)?.closest?.("a, button, input, textarea, select");
  const onPointer = (ev: PointerEvent) => {
    if (!reducedMotion) {
      pointer.x = (ev.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (ev.clientY / window.innerHeight) * 2 - 1;
    }
    // a coin's name is a link of its own: pointing at it lights its coin
    const label = (ev.target as Element | null)?.closest?.(".hero-coin-label") as HTMLElement | null;
    setHover(label ? navLabels.indexOf(label) : overUi(ev) ? -1 : pick(ev.clientX, ev.clientY));
  };
  const setHover = (next: number) => {
    if (next === hovered) return;
    hovered = next;
    host.style.cursor = hovered >= 0 ? "pointer" : "";
    if (reducedMotion) start(); // no loop running: redraw the still frame with the hover state
  };
  // keyboard focus on a coin's name lights the coin too
  const onFocus = (ev: FocusEvent) => setHover(navLabels.indexOf(ev.target as HTMLElement));
  const onBlur = () => setHover(-1);
  const onClick = (ev: MouseEvent) => {
    if (overUi(ev)) return;
    const i = pick(ev.clientX, ev.clientY); // taps have no prior hover, so pick at click time
    if (i >= 0) onNavigate?.(i);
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
    placeLabels();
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
  window.addEventListener("pointermove", onPointer, { passive: true });
  host.addEventListener("click", onClick);
  host.addEventListener("focusin", onFocus);
  host.addEventListener("focusout", onBlur);
  // reduced motion: one composed still frame, mid-flow
  if (reducedMotion) time = 12;
  start();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      host.removeEventListener("click", onClick);
      host.removeEventListener("focusin", onFocus);
      host.removeEventListener("focusout", onBlur);
      host.style.cursor = "";
      [coinGeo, rupeeGeo, dustGeo].forEach((g) => g.dispose());
      [material, dustMat].forEach((mt) => mt.dispose());
      coins.dispose();
      rupees.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
