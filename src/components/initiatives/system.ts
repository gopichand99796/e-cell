import { flight } from "./flight";
import { travelPass } from "./pass";
import * as T from "three";
import { cameraSettings as config, orbits, smooth, timing as times, type Playback } from "./config";
import { layout, separate, type Box } from "./layout";
import { sculpture } from "./sculptures";
import { glowMap, lamp, studio } from "./light";

const rad = Math.PI / 180;
const tau = Math.PI * 2;
const origin = new T.Vector3();
const clamp = T.MathUtils.clamp;
const damp = T.MathUtils.damp;

export function createSystem(
  stage: HTMLElement,
  state: Playback,
  media: MediaQueryList,
  onDetail: () => void,
  onFinish: () => void,
  onLoss: () => void,
) {
  const canvas = stage.querySelector("canvas")!;
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(10, 1, 0.1, 220);
  const env = studio();
  const glow = glowMap();
  const sun = lamp(glow);
  const journey = flight();
  const pass = travelPass();
  let baseFov = camera.fov;
  let flightHeight = 1;
  const key = new T.DirectionalLight(0xffedcf, 1.65);
  key.position.set(-5, 8, 5);
  const spot = new T.PointLight(0xffce77, 0, 4);
  scene.add(sun.root, sun.light, key, spot, new T.HemisphereLight(0xffeed7, 0xffaf58, 0.52));
  const dustGeometry = new T.BufferGeometry();
  const dustPositions = new T.BufferAttribute(new Float32Array(config.stars * 3), 3);
  dustGeometry.setAttribute("position", dustPositions);
  const dust = new T.Points(
    dustGeometry,
    new T.PointsMaterial({
      color: 0xffc263,
      map: glow,
      transparent: true,
      size: 5,
      sizeAttenuation: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  const brand = stage.querySelector<HTMLElement>(".solar-brand")!;
  const buttons = Array.from(stage.querySelectorAll("button"));
  const labels = buttons.map((b) => b.querySelector("span")!);
  const leaders = buttons.map((b) => b.querySelector("i")!);
  const plane = new T.Group();
  const normal = new T.Vector3();
  const anchors = Array.from({ length: orbits.length + 1 }, () => ({
    x: 0,
    y: 0,
    radius: 0,
    lift: 0,
    shrink: 1,
    limit: 0,
  }));
  scene.add(plane);
  const bodies = orbits.map((spec, i) => {
    const mesh = sculpture(spec.model, env);
    const points = Array.from(
      { length: 256 },
      (_, j) => new T.Vector3(Math.cos((j * tau) / 256), Math.sin((j * tau) / 256), 0),
    );
    const ring = new T.LineLoop(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: 0xdca14c, transparent: true, opacity: 0.09, depthWrite: false }),
    );
    ring.scale.setScalar(spec.radius);
    const glint = new T.Mesh(
      new T.SphereGeometry(0.04, 8, 6),
      new T.MeshBasicMaterial({ color: 0xffdb8d, transparent: true }),
    );
    plane.add(ring, glint);
    scene.add(mesh.root);
    return {
      mesh,
      pose: new T.Quaternion(),
      ring,
      glint,
      spec,
      i,
      highlight: 0,
      angle: spec.phase * rad,
      box: { x: 0, y: 0, w: 0, h: 0 },
    };
  });
  let width = 0,
    height = 0,
    scale = 1,
    unit = 1,
    portrait = false,
    ratio = 1;
  let labelSizes: Box[] = [],
    previous: Box[] = [];
  const pointer = new T.Vector2(),
    offset = new T.Vector2();
  const view = new T.Vector3(),
    sweep = new T.Vector3(),
    projected = new T.Vector3();
  const mobile = () => width < 700;
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    flightHeight = Math.max(
      1,
      (height + 2 * Math.max(stage.offsetTop, stage.parentElement!.clientHeight - stage.offsetTop - height)) /
        height,
    );
    portrait = height > width * 1.18;
    const long = portrait ? height : width,
      short = portrait ? width : height;
    const tilt = (portrait ? 80 : config.tilt) * rad;
    const elevation = clamp(((short - 90) / (long - 90)) * 0.79, 0.24, 0.82);
    const incline = Math.asin(
      Math.min(elevation, portrait ? 0.68 : Math.max(Math.sin(config.elevation * rad), elevation * 0.99)),
    );
    plane.rotation.set(-Math.PI / 2 + incline, 0, -tilt, "ZXY");
    plane.updateMatrix();
    normal.set(0, 0, 1).transformDirection(plane.matrix);
    scale = Math.min(
      (long - clamp(long * 0.097, 88, 195)) / 25.8,
      (short - (mobile() ? 64 : Math.max(95, short * 0.17))) /
        (27 * Math.hypot(Math.sin(tilt), Math.cos(tilt) * Math.sin(incline))),
    );
    if (portrait)
      scale = Math.min(
        (long - 90) / 25.8,
        (short - 70) / (27 * Math.hypot(Math.cos(tilt), Math.sin(incline))),
      );
    scale = Math.max(5, scale);
    unit = clamp(Math.min(long * 0.032, short * 0.076), mobile() ? 20 : 29, 65) / scale;
    camera.aspect = width / height;
    baseFov = camera.fov = (2 * Math.atan(height / (2 * scale * config.distance))) / rad;
    camera.updateProjectionMatrix();
    ratio = Math.min(window.devicePixelRatio, 1.25, Math.sqrt(1250000 / (width * height)));
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setSize(width, height, false);
    }
    labelSizes = labels.map((l) => ({ x: 0, y: 0, w: l.offsetWidth, h: l.offsetHeight }));
    previous = [];
  }
  let time = 0,
    local = 0,
    velocity = 1,
    last = 0,
    frame = 0,
    visible = false,
    alive = true,
    slowFrames = 0;
  let gearTime = 0;
  const pixel = new T.Vector2();
  // Draw one complete frame offscreen, including the projected labels.
  // Only run the continuous orbit loop while the scene is in view.
  let compiled = false;
  let needsPaint = true;
  let scrollingUntil = 0;
  function onScroll() {
    if (visible) scrollingUntil = performance.now() + 90;
  }
  function render(now: number) {
    frame = 0;
    if (!compiled || (!visible && !needsPaint) || document.hidden || !alive) return;
    if (!needsPaint && state.selected < 0 && now < scrollingUntil && now - last < 1000 / 30 - 1) {
      schedule();
      return;
    }
    needsPaint = false;
    const delta = last ? (now - last) / 1000 : 0;
    last = now;
    const dt = Math.min(0.075, delta);
    if (delta > 0.026 && delta < 0.2 && ratio > 1 && ++slowFrames > 35) {
      ratio = Math.max(1, ratio - 0.25);
      renderer.setPixelRatio(ratio);
      slowFrames = 0;
    }
    const reduced = media.matches;
    const selected = state.selected;
    const reverse = state.phase === "return";
    const busy = selected >= 0;
    const target = bodies[selected];
    const hover = busy ? -1 : state.hover;
    const t = (state.elapsed += busy ? Math.min(delta, 0.1) * (reduced ? 18 : 1) : 0);
    const cursor = journey.seek(t, reverse, reduced);
    if (busy && !reverse && state.phase !== "detail") {
      if (t >= times.reveal) {
        state.phase = "detail";
        onDetail();
      } else
        state.phase =
          t < 0.4 ? "charging" : t < times.launch ? "entry" : t < times.impact ? "flight" : "impact";
    } else if (!busy) state.phase = hover < 0 ? "idle" : "hover";
    const { entry, charge, impact, dim, speed } = journey.values;
    const pulse = reverse ? 0 : Math.sin(impact * Math.PI);
    const running = !reduced && !state.paused;
    if (!running) velocity = 0;
    else if (busy) velocity *= reverse || t >= times.stop ? 0 : Math.pow(1 - t / times.stop, dt * 12);
    else velocity = damp(velocity, hover < 0 ? 1 : 0, 12, dt);
    time += velocity * dt;
    if (!reduced) local += dt * (1 - dim * 0.78);
    const active = target ?? bodies[hover];
    const focus = active?.mesh.root.position ?? origin;
    // Each pivot follows an exact circle. Only the sculpture's altitude
    // changes when its projected silhouette approaches another one.
    const updatePosition = !busy || (t <= times.stop && !reverse) || !target.mesh.root.position.lengthSq();
    if (updatePosition) {
      anchors[0].radius = unit * (portrait ? 1.41 : 1.62);
      anchors[0].y = portrait ? 0 : -11 / scale;
      for (const b of bodies) {
        const a = anchors[b.i + 1];
        b.angle = b.spec.phase * rad + (time * tau) / b.spec.period;
        const x = b.spec.radius * Math.cos(b.angle),
          y = -b.spec.radius * Math.sin(b.angle);
        const pos = b.mesh.root.position.set(x, y, 0).applyMatrix4(plane.matrix);
        const depth = config.distance / (config.distance - pos.z);
        a.x = x * depth;
        a.y = y * normal.z * depth;
        a.radius = unit * b.spec.size * depth * (b.spec.model === "hands" ? 0.86 : 1.03);
        const edge = Math.min(
          width / (2 * scale) - Math.abs(pos.x) * depth,
          height / (2 * scale) - Math.abs(pos.y) * depth,
        );
        a.limit = clamp((edge - a.radius * 1.13 - 0.1) / depth, 0, Math.min(1.65, unit * 1.85));
      }
      separate(anchors, dt);
      bodies.forEach(({ mesh, i }) => {
        const altitude = anchors[i + 1].lift / Math.hypot(normal.x, normal.y);
        mesh.root.position.addScaledVector(normal, altitude + Math.sin(local * 1.1 + i * 1.7) * 0.04 * unit);
      });
    }
    for (const b of bodies) {
      const { spec, i, mesh, ring, glint } = b;
      b.highlight = damp(b.highlight, active === b ? 1 : 0, 12, dt);
      const h = b.highlight;
      const size = unit * spec.size * (anchors[i + 1].shrink * (1 - h) + h * 1.12);
      mesh.root.scale.setScalar(size);
      const fade =
        active && b !== active
          ? 1 -
            (0.33 + 0.16 * dim + 0.47 * smooth(journey.values.travelProgress, 0.5, 0.99)) * active.highlight
          : 1;
      mesh.root.quaternion.copy(b.pose);
      if (b === target && spec.model === "gears" && !reverse) gearTime += dt * pulse * 4;
      mesh.update(
        local,
        b === target && !reverse ? pulse : 0,
        h,
        spec.model === "gears" ? gearTime : impact,
        fade,
      );
      b.pose.copy(mesh.root.quaternion);
      ring.material.opacity = (0.092 + 0.15 * h) * (1 - dim * 0.65) + speed * 0.22;
      glint.visible = h > 0.01 && !busy;
      glint.material.opacity = h;
      glint.position.set(spec.radius * Math.cos(local * 0.5), -spec.radius * Math.sin(local * 0.5), 0);
    }
    if (!busy && !reduced) offset.lerp(pointer, 1 - Math.exp(-dt * 4));
    view.set(offset.x, offset.y, config.distance);
    camera.position.copy(view);
    camera.lookAt(origin);
    const stretch = 1 + (flightHeight - 1) * entry;
    if (entry || canvas.style.transform) canvas.style.transform = entry ? "scaleY(" + stretch + ")" : "";
    camera.aspect = width / (height * stretch);
    if (camera.fov !== baseFov) {
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
    }
    sun.root.scale.setScalar(unit * 1.55 * (1 + charge * 0.08));
    sun.root.visible = cursor < 0.79 || reduced;
    if (target && !reduced) {
      journey.pose(
        camera,
        view,
        baseFov,
        sun.root,
        target.mesh.root,
        bodies.filter((b) => b !== target).map((b) => b.mesh.root),
        normal,
        width / (height * flightHeight),
      );
    }
    camera.updateMatrixWorld();
    sun.update(local, charge, active?.highlight ?? 0);
    dustGeometry.setDrawRange(0, mobile() ? 24 : config.stars);
    for (let i = 0; i < config.stars; i++) {
      const life = (local * 0.12 + i * 0.618) % 1,
        angle = i * 9.2 + life;
      const r = (0.45 + life * 1.55) * unit * (1 - 0.88 * charge);
      dustPositions.setXYZ(
        i,
        r * Math.sin(angle),
        r * Math.cos(angle) + life * unit * (1 - charge),
        0.3 + (i % 3),
      );
    }
    dustPositions.needsUpdate = true;
    dust.material.opacity = sun.root.visible ? 0.58 + charge * 0.4 : 0;
    spot.position.copy(focus).multiplyScalar(0.88 + 0.12 * dim);
    sweep.set(0, 0, unit);
    if (target && !reverse) {
      if (target.spec.model === "hands") sweep.x += (impact * 2 - 1) * unit * pulse;
      if (target.spec.model === "trophy") {
        sweep.x += Math.sin(tau * impact) * unit * pulse;
        sweep.y += Math.cos(tau * impact) * unit * pulse;
      }
    }
    spot.position.add(sweep.applyQuaternion(camera.quaternion));
    spot.intensity = (active?.highlight ?? 0) * unit * unit * (2 + pulse * 3);
    spot.distance = 4 * unit;
    if (entry === 0) {
      function project(position: T.Vector3) {
        projected.copy(position).project(camera);
        pixel.set(((projected.x + 1) * width) / 2, ((1 - projected.y) * height) / 2);
        return config.distance / (camera.position.z - position.z);
      }
      const lampSize = unit * 1.55 * scale;
      brand.style.transform =
        "translate(" + width / 2 + "px," + (height / 2 + lampSize + 5) + "px) translateX(-50%)";
      brand.style.opacity = String(1 - dim);
      const boxes = bodies.map((b) => {
        const depth = project(b.mesh.root.position);
        const size = b.mesh.root.scale.x * scale * depth * 2;
        const name = b.spec.model;
        const w = size * (name === "mic" ? 0.63 : 1),
          h = size * (name === "hands" ? 0.61 : name === "gears" ? 0.81 : name === "case" ? 0.94 : 1);
        Object.assign(b.box, { x: pixel.x, y: pixel.y, w, h });
        return b.box;
      });
      boxes.push({ x: width / 2, y: height / 2 + 11, w: lampSize * 1.4, h: lampSize * 2 + 32 });

      previous = layout(width, height, boxes, labelSizes, previous, selected >= 0 ? selected : hover, dt);
      bodies.forEach(({ box, i }, j) => {
        const button = buttons[i],
          label = labels[i],
          leader = leaders[i];
        const pos = previous[j];
        const dx = pos.x - box.x,
          dy = pos.y - box.y;
        const w = Math.max(44, box.w),
          h = Math.max(44, box.h);
        button.style.width = w + "px";
        button.style.height = h + "px";
        button.style.transform = "translate(" + (box.x - w / 2) + "px," + (box.y - h / 2) + "px)";
        button.style.zIndex = String(i === hover ? 30 : Math.round(bodies[i].mesh.root.position.z + 13));
        label.style.transform = "translate(-50%,-50%) translate(" + dx + "px," + dy + "px)";
        const dist = Math.hypot(dx, dy),
          start = Math.min(box.w, box.h) * 0.48;
        const end = Math.min((pos.w * dist) / (2 * Math.abs(dx)), (pos.h * dist) / (2 * Math.abs(dy)));
        leader.style.width = dist > start + end + 14 ? Math.max(0, dist - start - end - 3) + "px" : "0px";
        leader.style.transform = "rotate(" + Math.atan2(dy, dx) + "rad) translateX(" + start + "px)";
        button.style.opacity = String((1 - dim) * (1 - (i !== hover ? 0.38 * (active?.highlight ?? 0) : 0)));
      });
    } else {
      brand.style.opacity = "0";
      for (const b of buttons) b.style.opacity = "0";
    }
    if (entry > 0) pass.draw(renderer, scene, camera, journey.values, mobile(), focus);
    else renderer.render(scene, camera);
    if (!stage.hasAttribute("data-painted")) stage.setAttribute("data-painted", "");
    if (reverse && t >= times.back) {
      state.selected = -1;
      state.elapsed = 0;
      state.phase = "idle";
      onFinish();
    }
    if (visible && (state.phase !== "detail" || t < times.open)) schedule();
    else last = 0;
  }
  function schedule() {
    if (alive && compiled && (visible || needsPaint) && !document.hidden && !frame) frame = requestAnimationFrame(render);
  }
  function move(e: PointerEvent) {
    if (e.pointerType !== "mouse" || state.selected >= 0) return;
    const rect = stage.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / width - 0.5) * 3, ((e.clientY - rect.top) / height - 0.5) * -2);
  }
  function visibility() {
    last = 0;
    schedule();
  }
  function measure() {
    needsPaint = true;
    resize();
    schedule();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visibility();
  });
  observer.observe(stage);
  const size = new ResizeObserver(measure);
  size.observe(stage);
  labels.forEach((l) => size.observe(l));
  const watch = new MutationObserver(schedule);
  watch.observe(stage.parentElement!, {
    attributes: true,
    attributeFilter: ["data-return", "data-detail", "data-ready"],
  });
  window.addEventListener("scroll", onScroll, { passive: true });
  stage.addEventListener("pointermove", move);
  document.addEventListener("visibilitychange", visibility);
  canvas.addEventListener("webglcontextlost", onLoss);
  document.fonts.ready.then(() => {
    if (alive) measure();
  });
  resize();
  // Start GPU program compilation while the section is still below the fold.
  renderer.compileAsync(scene, camera).then(() => {
    if (!alive) return;
    compiled = true;
    schedule();
  }, () => {
    if (alive) onLoss();
  });
  return () => {
    alive = false;
    stage.removeAttribute("data-painted");
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
    observer.disconnect();
    size.disconnect();
    watch.disconnect();
    stage.removeEventListener("pointermove", move);
    document.removeEventListener("visibilitychange", visibility);
    canvas.removeEventListener("webglcontextlost", onLoss);
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points || o instanceof T.Sprite) {
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    journey.dispose();
    pass.dispose();
    canvas.style.transform = "";
    env.dispose();
    renderer.dispose();
  };
}
