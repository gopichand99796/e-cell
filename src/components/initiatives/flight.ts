import * as T from "three";
import { gsap } from "gsap";
import { smooth, timing } from "./config";

const radians = Math.PI / 180;
const up = new T.Vector3(0, 1, 0);
const mix = T.MathUtils.lerp;

// Store the route once the orbits stop. Try both sides of the orbital plane
// and several approach angles so an inner sculpture cannot block the lens.
export function route(
  bulb: T.Object3D,
  object: T.Object3D,
  others: T.Object3D[],
  normal: T.Vector3,
  aspect: number,
) {
  const start = bulb.getWorldPosition(new T.Vector3());
  const end = object.getWorldPosition(new T.Vector3());
  const radial = end.clone().sub(start).normalize();
  const side = new T.Vector3().crossVectors(radial, normal).normalize();
  const bounds = new T.Box3().setFromObject(object, true);
  const sphere = bounds.getBoundingSphere(new T.Sphere());
  const obstacles = others.map((o) => {
    const s = new T.Box3().setFromObject(o, true).getBoundingSphere(new T.Sphere());
    s.radius = s.radius * 0.85 + 0.14;
    return s;
  });
  const length = start.distanceTo(end);
  const stop = Math.min(
    length * 0.55,
    Math.max(sphere.radius * 1.45, (object.scale.x * 4.6) / Math.min(1, aspect * 1.15)),
  );
  let best = -Infinity;
  let curve = new T.CubicBezierCurve3();
  const sample = new T.Vector3();
  for (const bend of [0.12, -0.12, 0.24, -0.24, 0.46, -0.46, 0.72, -0.72]) {
    for (const yaw of [0, 0.36, -0.36, 0.78, -0.78]) {
      const forward = radial
        .clone()
        .addScaledVector(side, yaw)
        .addScaledVector(normal, -bend * 0.98)
        .normalize();
      const finish = end.clone().addScaledVector(forward, -stop);
      const span = start.distanceTo(finish);
      const a = start
        .clone()
        .lerp(finish, 0.34)
        .addScaledVector(normal, span * bend)
        .addScaledVector(side, 0.035 * span);
      const b = finish.clone().addScaledVector(forward, -span * 0.32);
      const candidate = new T.CubicBezierCurve3(start, a, b, finish);
      let clearance = Infinity;
      for (let j = 0; j <= 56; j++) {
        candidate.getPoint(j / 56, sample);
        for (const s of obstacles) clearance = Math.min(clearance, s.distanceToPoint(sample));
      }
      // Also check the sightline between the stopping point and the subject.
      const line = new T.Line3(finish, end);
      for (const s of obstacles) {
        line.closestPointToPoint(s.center, true, sample);
        clearance = Math.min(clearance, s.distanceToPoint(sample));
      }
      const score = Math.min(clearance, 0.28) - 0.12 * Math.abs(yaw) - 0.18 * Math.abs(bend);
      if (score > best) {
        curve = candidate;
        best = score;
      }
      if (clearance > 0.28 && yaw === 0) break;
    }
  }
  // Fit the actual front silhouette, including portrait viewports.
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(curve.v3, end, up));
  const rotation = object.quaternion.clone();
  object.quaternion.premultiply(q);
  object.updateMatrixWorld(true);
  const local = new T.Matrix4().compose(curve.v3, q, new T.Vector3(1, 1, 1)).invert();
  const frame = new T.Box3();
  const matrix = new T.Matrix4();
  object.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    matrix.multiplyMatrices(local, node.matrixWorld);
    const p = node.geometry.attributes.position;
    for (let j = 0; j < p.count; j++) {
      sample.fromBufferAttribute(p, j).applyMatrix4(matrix);
      frame.expandByPoint(sample.multiplyScalar(1 / Math.max(0.01, -sample.z)));
    }
  });
  object.quaternion.copy(rotation);
  object.updateMatrixWorld(true);
  const extent = frame.getSize(sample);
  const fit = Math.max(extent.y / 0.57, extent.x / (aspect * 0.78));
  const fov = T.MathUtils.clamp((2 * Math.atan(fit / 2)) / radians, 35, 45);
  const fitScale = T.MathUtils.clamp((2 * Math.tan((fov * radians) / 2)) / fit, 0.25, 1.25);
  return { curve, end, q, fov, fitScale };
}

export function flight() {
  // The existing visibility-aware render loop is the only clock. Seeking the
  // same paused timeline backwards also handles Escape during a partial trip.
  const values = {
    dim: 0,
    charge: 0,
    entry: 0,
    turn: 0,
    bloom: 0,
    travelProgress: 0,
    speed: 0,
    impact: 0,
    reveal: 0,
  };
  const travel = timing.impact - timing.launch;
  const timeline = gsap
    .timeline({ paused: true, defaults: { ease: "sine.inOut" } })
    .to(values, { dim: 1, duration: 0.34 }, 0)
    .to(values, { charge: 1, duration: 0.45 }, 0)
    .to(values, { entry: 1, duration: 0.5 }, 0.4)
    .to(values, { bloom: 1, duration: 0.115 }, 0.665)
    .to(values, { turn: 1, duration: 0.115 }, 0.78)
    .to(values, { bloom: 0, duration: 0.18 }, 0.9)
    .to(values, { charge: 0, duration: 0.18 }, 0.9)
    .to(values, { travelProgress: 1, duration: travel }, timing.launch)
    .to(values, { speed: 1, duration: travel * 0.45 }, timing.launch)
    .to(values, { speed: 0, duration: travel * 0.55 }, timing.launch + travel * 0.45)
    .to(values, { impact: 1, duration: timing.reveal - timing.impact, ease: "sine.out" }, timing.impact)
    .to(values, { reveal: 1, duration: timing.open - timing.reveal }, timing.reveal);
  let path: ReturnType<typeof route> | undefined;
  let cursor = 0,
    returnFrom = 0,
    returning = false;
  const aim = new T.Vector3(),
    ahead = new T.Vector3(),
    matrix = new T.Matrix4();
  const facing = new T.Quaternion(),
    overview = new T.Quaternion();
  return {
    values,
    seek(elapsed: number, reverse: boolean, reduced: boolean) {
      if (reverse && !returning) returnFrom = cursor;
      returning = reverse;
      cursor = reverse
        ? returnFrom * (1 - Math.min(1, elapsed / timing.back))
        : Math.min(elapsed, timing.open);
      timeline.time(reduced ? 0 : cursor);
      if (cursor < timing.stop) path = undefined;
      return cursor;
    },
    pose(
      camera: T.PerspectiveCamera,
      view: T.Vector3,
      baseFov: number,
      bulb: T.Group,
      object: T.Group,
      others: T.Group[],
      normal: T.Vector3,
      aspect: number,
    ) {
      if (cursor >= timing.stop && !path) path = route(bulb, object, others, normal, aspect);
      if (!path || !values.entry) return;
      const { curve, end, q, fov, fitScale } = path;
      const { entry, turn, travelProgress: p, speed } = values;
      const spread = smooth(cursor, 0.79, 1.03);
      camera.fov = mix(mix(baseFov, 45, entry), mix(68, fov, smooth(p, 0.42, 1)) + 12 * speed, spread);
      camera.updateProjectionMatrix();
      // Exponential dolly compensates for the long-lens overview. The final
      // approach crosses the luminous logo only under the full bloom.
      const distance = (Math.pow(1 + view.length(), 1 - entry) - 1) * (1 - turn);
      camera.position.copy(view).setLength(distance).add(curve.v0);
      camera.lookAt(curve.v0);
      overview.copy(camera.quaternion);
      if (turn > 0) {
        if (turn === 1) curve.getPointAt(p, camera.position);
        curve.getPointAt(Math.min(1, p + 0.08), ahead);
        aim.copy(ahead).lerp(end, 0.53 + 0.47 * p);
        facing.setFromRotationMatrix(matrix.lookAt(camera.position, aim, up));
        camera.quaternion.copy(overview).slerp(facing, turn);
        object.quaternion.premultiply(facing.identity().slerp(q, turn));
        object.scale.multiplyScalar(mix(1, fitScale, turn));
      }
    },
    dispose() {
      timeline.kill();
    },
  };
}
