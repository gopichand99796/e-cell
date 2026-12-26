import * as T from "three";
import { cameraSettings } from "./config";

// A small strip of studio lights on each cube face gives brass its
// reflections without filtering a floating-point panorama on first scroll.
export function studio() {
  const faces = Array.from({ length: 6 }, (_, i) => {
    const face = document.createElement("canvas");
    face.width = face.height = 64;
    const ctx = face.getContext("2d")!;
    const bands = ctx.createLinearGradient(0, 0, i % 2 ? 8 : 24, 64);
    for (const [stop, color] of [
      [0, "#402009"], [.14, "#ffde96"], [.21, "#fff7db"], [.31, "#682f09"],
      [.54, "#160d08"], [.64, "#e0a34b"], [.73, "#fff7d0"], [.86, "#492805"], [1, "#100807"],
    ] as const) bands.addColorStop(stop, color);
    ctx.fillStyle = bands;
    ctx.fillRect(0, 0, 64, 64);
    return face;
  });
  const map = new T.CubeTexture(faces);
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

export function glowMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [n, a] of [
    [0, 1],
    [0.1, 0.8],
    [0.25, 0.38],
    [0.55, 0.085],
    [1, 0],
  ])
    g.addColorStop(n, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export function glow(map: T.Texture, color: number) {
  return new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  );
}

export function lamp(map: T.Texture) {
  const root = new T.Group();
  const light = new T.PointLight(0xffb347, cameraSettings.lamp, 22, 2);
  light.position.z = 1;
  const halo = glow(map, 0xff8e11);
  halo.position.z = -0.6;
  const glass = new T.Mesh(
    new T.SphereGeometry(0.63, 48, 32),
    new T.MeshPhongMaterial({
      color: 0xffad42,
      transparent: true,
      opacity: 0.24,
      shininess: 90,
      specular: 0xffefc0,
      depthWrite: false,
    }),
  );
  glass.position.y = 0.19;
  const edge = new T.Mesh(
    new T.TorusGeometry(0.63, 0.014, 8, 64, Math.PI * 1.45),
    new T.MeshBasicMaterial({ color: 0xffc965 }),
  );
  edge.rotation.z = -Math.PI * 0.225;
  edge.position.y = 0.19;
  edge.scale.y = 0.99;
  const spark = glow(map, 0xffbb37);
  spark.position.set(0, -0.56, 0.75);
  spark.scale.setScalar(1.45);
  root.add(edge, spark);
  const logo = new T.TextureLoader().load("/images/ecell-logo.png");
  logo.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(1.286, 2),
    new T.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false }),
  );
  face.position.z = 0.65;
  face.renderOrder = 3;
  root.add(halo, glass, face);
  const brass = new T.MeshPhongMaterial({ color: 0xffbc51, specular: 0xffda91, shininess: 54 });
  for (let i = 0; i < 3; i++) {
    const thread = new T.Mesh(new T.TorusGeometry(0.217, 0.044, 10, 36), brass);
    thread.rotation.x = Math.PI / 2 - 0.1;
    thread.position.y = -0.704 - i * 0.119;
    root.add(thread);
  }
  const wire = new T.MeshBasicMaterial({ color: 0xffeaad });
  for (const k of [-1, 1]) {
    const strand = new T.Mesh(new T.CylinderGeometry(0.01, 0.012, 0.48, 8), wire);
    strand.position.set(k * 0.068, -0.34, 0.08);
    strand.rotation.z = -k * 0.23;
    root.add(strand);
  }
  return {
    root,
    light,
    update(t: number, charge: number, hover: number) {
      const breath = 1 + 0.075 * Math.sin(t * 1.26);
      halo.scale.setScalar(4.4 * breath + charge * 2.3);
      halo.material.opacity = 0.82 * breath + charge * 0.65 + hover * 0.1;
      light.intensity = cameraSettings.lamp * (breath + charge * 1.4 + hover * 0.22);
      face.material.color.setScalar(1.68 + charge * 2);
      glass.material.opacity = 0.23 + charge * 0.23;
    },
  };
}
