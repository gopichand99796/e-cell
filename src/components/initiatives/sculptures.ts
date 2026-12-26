import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { orbits } from "./config";

type Point = [number, number, number];
type Profile = [number, number][];
const tau = Math.PI * 2;

// Batch fixed details by finish. Articulated parts stay in their own groups.
function batch(group: T.Group) {
  const sets = new Map<T.Material, T.BufferGeometry[]>();
  for (const m of [...group.children]) {
    if (m instanceof T.Group) batch(m);
    if (!(m instanceof T.Mesh)) continue;
    m.updateMatrix();
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    g.applyMatrix4(m.matrix);
    if (!sets.has(m.material)) sets.set(m.material, []);
    sets.get(m.material)!.push(g);
    group.remove(m);
    if (g !== m.geometry) m.geometry.dispose();
  }
  sets.forEach((parts, finish) => {
    const geometry = mergeGeometries(parts);
    group.add(new T.Mesh(geometry, finish));
    parts.forEach((g) => g.dispose());
  });
}

export function sculpture(kind: (typeof orbits)[number]["model"], envMap: T.CubeTexture) {
  const root = new T.Group();
  const metal = (color: number, roughness = 0.23, metalness = 0.89) =>
    new T.MeshPhongMaterial({
      color, envMap, combine: T.MixOperation, reflectivity: metalness * .55,
      specular: new T.Color(0xffe7b4).multiplyScalar(metalness),
      shininess: Math.round(3 / (roughness * roughness)),
    });
  const gold = metal(0xe5a045),
    trim = metal(0xffcb75, 0.17),
    bronze = metal(0xb26929, 0.32);
  const ink = metal(0x15120f, 0.42, 0.28),
    accent = metal(0xffbd55, 0.25);
  const fire = new T.MeshBasicMaterial({ color: 0xffde89 });
  const finishes = [gold, trim, bronze, ink, accent];
  function part(parent: T.Group, x = 0, y = 0, z = 0) {
    const group = new T.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }
  function add(p: T.Group, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(g, m);
    mesh.position.set(x, y, z);
    p.add(mesh);
    return mesh;
  }
  function box(p: T.Group, m: T.Material, w: number, h: number, d: number, r: number, x = 0, y = 0, z = 0) {
    return add(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
  }
  function turn(p: T.Group, m: T.Material, profile: Profile) {
    return add(
      p,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        36,
      ),
      m,
    );
  }
  function rim(p: T.Group, m: T.Material, r: number, t: number, y: number, z = 0) {
    return add(p, new T.TorusGeometry(r, t, 6, 36), m, 0, y, z);
  }
  function pipe(p: T.Group, m: T.Material, r: number, ...points: Point[]) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    return add(p, new T.TubeGeometry(path, points.length * 4, r, 8), m);
  }
  function bead(p: T.Group, m: T.Material, r: number, ...coords: Point) {
    return add(p, new T.SphereGeometry(r, 18, 12), m, ...coords);
  }
  let animate = (time: number, pulse: number, hover: number, progress: number) => {
    root.rotation.y = 0.28 * Math.sin(time * 0.55) + pulse * 0.1 + hover * 0.06 + progress * 0.05;
  };
  if (kind === "rocket") {
    const hull = part(root);
    turn(hull, gold, [
      [0, -0.69],
      [0.21, -0.69],
      [0.31, -0.38],
      [0.35, -0.08],
      [0.34, 0.21],
      [0.29, 0.47],
      [0.2, 0.72],
      [0.09, 0.93],
      [0, 1.04],
    ]);
    turn(hull, bronze, [
      [0, -0.83],
      [0.24, -0.83],
      [0.18, -0.7],
      [0.23, -0.65],
    ]);
    for (const [r, y] of [
      [0.24, -0.82],
      [0.25, -0.61],
      [0.26, 0.55],
    ])
      rim(hull, trim, r, 0.021, y).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const fin = part(hull);
      fin.rotation.y = (i * tau) / 3 + Math.PI / 2;
      const shape = new T.Shape();
      shape.moveTo(0.21, -0.57);
      shape.lineTo(0.32, -0.1);
      shape.quadraticCurveTo(0.69, -0.33, 0.67, -0.94);
      shape.quadraticCurveTo(0.48, -0.6, 0.21, -0.57);
      add(
        fin,
        new T.ExtrudeGeometry(shape, {
          depth: 0.055,
          bevelThickness: 0.025,
          bevelSize: 0.022,
          bevelSegments: 3,
        }),
        gold,
        0,
        0,
        -0.027,
      );
    }
    bead(hull, ink, 0.16, 0, 0.18, 0.323).scale.z = 0.32;
    rim(hull, trim, 0.163, 0.032, 0.18, 0.343);
    for (let i = 0; i < 8; i++)
      bead(
        hull,
        bronze,
        0.013,
        0.167 * Math.cos((i * tau) / 8),
        0.18 + 0.167 * Math.sin((i * tau) / 8),
        0.375,
      );
    const flame = part(hull, 0, -0.82);
    turn(flame, fire, [
      [0, -0.65],
      [0.12, -0.21],
      [0.1, 0],
      [0, 0],
    ]);
    const sparks = Array.from({ length: 7 }, () => part(flame));
    sparks.forEach((s) => bead(s, fire, 0.018, 0, 0, 0));
    animate = (t, p) => {
      hull.rotation.set(-0.12, 0.27 * Math.sin(t * 0.65) - 0.36, -0.82 + 0.095 * Math.sin(t * 0.8));
      flame.scale.y = 0.38 + 0.09 * Math.sin(t * 17) + 1.6 * p;
      sparks.forEach((s, i) => {
        const a = (t * 1.9 + i / 7) % 1;
        s.position.set(Math.sin(i * 7) * a * 0.19, -0.25 - a, 0.05);
        s.scale.setScalar(1 - a);
      });
    };
  } else if (kind === "trophy") {
    turn(root, ink, [
      [0, -0.97],
      [0.57, -0.97],
      [0.57, -0.87],
      [0.49, -0.82],
      [0.49, -0.68],
      [0, -0.68],
    ]);
    turn(root, gold, [
      [0, -0.69],
      [0.46, -0.69],
      [0.46, -0.62],
      [0.28, -0.57],
      [0.16, -0.43],
      [0.13, -0.28],
      [0.19, -0.2],
      [0.35, -0.11],
      [0.49, 0.06],
      [0.56, 0.26],
      [0.6, 0.6],
      [0.6, 0.79],
      [0.55, 0.79],
      [0.54, 0.45],
      [0.45, 0.17],
      [0.28, 0],
      [0, -0.1],
    ]);
    for (const [r, y] of [
      [0.57, -0.94],
      [0.49, -0.69],
      [0.23, -0.54],
      [0.17, -0.27],
      [0.59, 0.79],
      [0.59, 0.72],
    ])
      rim(root, trim, r, 0.025, y).rotation.x = Math.PI / 2;
    box(root, bronze, 0.44, 0.115, 0.025, 0.01, 0, -0.785, 0.49);
    for (const k of [-1, 1]) {
      pipe(
        root,
        trim,
        0.045,
        [k * 0.54, 0.61, 0],
        [k * 0.82, 0.8, 0],
        [k * 0.99, 0.68, 0],
        [k * 0.94, 0.37, 0],
        [k * 0.49, 0.02, 0],
        [k * 0.41, -0.1, 0],
        [k * 0.48, -0.15, 0],
      );
      bead(root, gold, 0.068, k * 0.48, -0.14, 0);
      pipe(root, bronze, 0.012, [0, 0.12, 0.51], [k * 0.22, 0.28, 0.53], [k * 0.29, 0.53, 0.52]);
      for (let i = 0; i < 6; i++) {
        const a = i * 0.19;
        bead(root, trim, 0.052, k * (0.08 + 0.26 * Math.sin(a)), 0.17 + i * 0.064, 0.522).scale.set(
          0.48,
          1,
          0.35,
        );
      }
    }
    root.rotation.x = 0.17;
    animate = (t, p) => {
      root.rotation.y = Math.sin(t * 0.55) * 0.38 + p * 0.26;
    };
  } else if (kind === "mic") {
    turn(root, gold, [
      [0, -1],
      [0.51, -1],
      [0.5, -0.93],
      [0.43, -0.88],
      [0.14, -0.85],
      [0.09, -0.75],
      [0.052, -0.7],
      [0.052, -0.26],
      [0.11, -0.22],
      [0, -0.2],
    ]);
    rim(root, ink, 0.49, 0.023, -0.965).rotation.x = Math.PI / 2;
    pipe(
      root,
      trim,
      0.046,
      [-0.46, 0.38, 0],
      [-0.45, -0.12, 0],
      [-0.28, -0.27, 0],
      [0, -0.3, 0],
      [0.28, -0.27, 0],
      [0.45, -0.12, 0],
      [0.46, 0.38, 0],
    );
    const head = part(root, 0, 0.39);
    box(head, ink, 0.71, 1.12, 0.57, 0.26);
    for (let i = -5; i <= 5; i++) {
      const w = 0.75 - Math.max(0, Math.abs(i) - 3) ** 2 * 0.055;
      box(head, gold, w, 0.056, w * 0.83, 0.027, 0, i * 0.104);
    }
    for (const k of [-1, 1]) {
      bead(head, bronze, 0.093, k * 0.45, 0, 0);
      box(head, trim, 0.065, 1.03, 0.055, 0.027, k * 0.085, 0, 0.292);
      pipe(
        head,
        trim,
        0.04,
        [k * 0.36, -0.24, 0],
        [k * 0.33, -0.44, 0],
        [0, -0.57, 0],
        [-k * 0.33, -0.44, 0],
        [-k * 0.36, 0.25, 0],
      );
    }
    const echo = part(root, 0, 0.33);
    rim(echo, fire, 0.62, 0.008, 0);
    animate = (t, p, h) => {
      root.rotation.y = 0.45 + 0.35 * Math.sin(0.56 * t);
      head.rotation.x = 0.23 * Math.cos(t * 0.83);
      const a = t % 2;
      echo.visible = p > 0.15 || (h > 0.5 && a < 0.42);
      echo.scale.setScalar(1 + p * 0.6 + a * 0.24);
    };
  } else if (kind === "case") {
    box(root, gold, 1.91, 1.22, 0.54, 0.12, 0, -0.13);
    box(root, ink, 1.86, 1.18, 0.575, 0.1, 0, -0.13);
    const lid = part(root, 0, 0.46, -0.29);
    box(lid, trim, 1.92, 0.58, 0.65, 0.085, 0, -0.23, 0.29);
    box(lid, ink, 1.88, 0.54, 0.68, 0.08, 0, -0.22, 0.29);
    pipe(
      lid,
      gold,
      0.055,
      [-0.36, 0.01, 0.26],
      [-0.29, 0.25, 0.26],
      [0, 0.28, 0.26],
      [0.29, 0.25, 0.26],
      [0.36, 0.01, 0.26],
    );
    for (const k of [-1, 1]) {
      box(lid, gold, 0.17, 0.085, 0.18, 0.03, k * 0.35, 0.065, 0.26);
      box(lid, accent, 0.2, 0.29, 0.09, 0.04, k * 0.56, -0.51, 0.66);
      box(lid, ink, 0.11, 0.05, 0.03, 0.01, k * 0.56, -0.54, 0.705);
      box(root, gold, 0.19, 0.15, 0.58, 0.045, k * 0.83, -0.65);
    }
    animate = (t, p) => {
      root.rotation.set(0.16, 0.32 + 0.22 * Math.sin(t * 0.63), 0);
      lid.rotation.x = -p * 0.65;
    };
  } else if (kind === "hands") {
    // Interleaved curled fingers, opposing palms and tapered jacket sleeves.
    for (const k of [-1, 1]) {
      const sleeve = part(root, k * 0.7, 0.04);
      sleeve.rotation.z = k * 0.38;
      box(sleeve, ink, 0.59, 0.56, 0.58, 0.095);
      for (const x of [-0.26, 0.26]) box(sleeve, gold, 0.032, 0.555, 0.58, 0.016, x);
      box(sleeve, trim, 0.105, 0.48, 0.51, 0.04, -k * 0.335);
      bead(sleeve, gold, 0.045, -k * 0.17, -0.13, 0.302);
      bead(root, gold, 0.31, k * 0.193, -0.065, -k * 0.09).scale.set(1.14, 0.81, 0.66);
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.33 - i * 0.074,
        y = 0.037 - i * 0.095;
      const finger = part(root, x, y, 0.17);
      finger.rotation.z = -0.62;
      const len = 0.38 - i * 0.034;
      pipe(finger, gold, 0.058, [-len, 0, 0.055], [-0.09, 0, 0.068], [0, 0, 0.034], [0.046, 0, -0.05]);
      bead(finger, gold, 0.059, 0, 0, 0.034);
      bead(root, bronze, 0.064, -0.28 + i * 0.082, -0.244 - i * 0.048, 0.12).scale.y = 1.26;
    }
    pipe(
      root,
      trim,
      0.077,
      [0.37, 0.09, 0.1],
      [0.12, 0.158, 0.24],
      [-0.016, 0.129, 0.293],
      [-0.157, 0.035, 0.31],
    );
    bead(root, trim, 0.078, -0.157, 0.035, 0.31);
    animate = (t, p) => {
      root.rotation.y = 0.24 * Math.sin(t * 0.7) + 0.26 * p;
      root.rotation.z = 0.07 * Math.sin(0.84 * t);
    };
  } else if (kind === "network") {
    const points: Point[] = [
      [-0.95, -0.41, 0],
      [-0.63, 0.39, 0.27],
      [0.03, 0.76, 0],
      [0.82, 0.34, 0.19],
      [0.68, -0.39, -0.2],
      [0, -0.66, 0.28],
      [-0.22, 0.03, 0.76],
      [0.14, 0.17, -0.77],
      [0.9, -0.17, -0.54],
    ];
    const nodeGold = points.map(() => gold.clone());
    const nodes = points.map((v, i) => {
      const n = part(root, ...v);
      bead(n, nodeGold[i], 0.134, 0, 0, 0);
      return n;
    });
    const paths = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [0, 6],
      [1, 6],
      [2, 6],
      [3, 6],
      [4, 6],
      [5, 6],
      [0, 7],
      [2, 7],
      [4, 7],
      [8, 7],
      [8, 3],
      [8, 4],
    ];
    paths.forEach(([a, b]) => pipe(root, trim, 0.019, points[a], points[b]));
    const signal = part(root);
    bead(signal, fire, 0.062, 0, 0, 0);
    animate = (t, p, h, progress) => {
      root.rotation.y = t * 0.33;
      const [a, b] = paths[Math.floor(t) % paths.length];
      signal.position.lerpVectors(nodes[a].position, nodes[b].position, t % 1);
      nodeGold.forEach((m, i) =>
        m.emissive
          .setHex(0xffb633)
          .multiplyScalar(p * 3 * Math.max(0, 1 - Math.abs(progress * 9 - i) * 0.42)),
      );
      nodes.forEach((n, i) =>
        n.scale.setScalar(1 + p * 0.64 * Math.max(0, 1 - Math.abs(progress * 9 - i) * 0.4)),
      );
    };
  } else {
    function gear(count: number, x: number, y: number) {
      const r = count * 0.043,
        group = part(root, x, y);
      const shape = new T.Shape();
      for (let i = 0; i < count; i++)
        for (const [a, d] of [
          [-0.5, -0.047],
          [-0.31, -0.047],
          [-0.19, 0.05],
          [0.19, 0.05],
          [0.31, -0.047],
        ]) {
          const angle = ((i + a) * tau) / count;
          const px = (r + d) * Math.cos(angle),
            py = (r + d) * Math.sin(angle);
          if (!i && a === -0.5) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
      shape.closePath();
      const hole = new T.Path();
      hole.absarc(0, 0, r * 0.43, 0, tau, true);
      shape.holes.push(hole);
      add(
        group,
        new T.ExtrudeGeometry(shape, {
          depth: 0.18,
          bevelSize: 0.012,
          bevelThickness: 0.02,
          bevelSegments: 2,
        }),
        gold,
        0,
        0,
        -0.09,
      );
      rim(group, bronze, r * 0.62, 0.034, 0, 0.11);
      rim(group, trim, r * 0.5, 0.027, 0, 0.14);
      return group;
    }
    const a = gear(13, -0.4, 0.1),
      b = gear(9, 0.52, -0.123);
    root.rotation.x = 0.23;
    animate = (t, p, h, progress) => {
      root.rotation.y = 0.22 * Math.sin(t * 0.53);
      const spin = t * 0.42 + ((progress * tau) / 13) * 3;
      a.rotation.z = spin - 0.238;
      b.rotation.z = (-spin * 13) / 9 - 0.238;
    };
  }
  batch(root);
  const baseColors = finishes.map((m) => m.color.clone());
  return {
    root,
    update(t: number, pulse: number, hover: number, progress: number, dim: number) {
      animate(t, pulse, hover, progress);
      for (const m of finishes) {
        m.reflectivity = (m === ink ? .04 : .49) * dim;
        m.color.copy(baseColors[finishes.indexOf(m)]).multiplyScalar(dim);
        m.emissive
          .setHex(0xff981f)
          .multiplyScalar(
            (m === ink ? 0 : 0.035) + hover * 0.085 + pulse * (m === accent ? 2 : m === ink ? 0 : 0.26),
          );
      }
      fire.color.setHex(0xffdf92).multiplyScalar(dim);
    },
  };
}
