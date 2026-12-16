import * as THREE from "three";

// Draw a small portrait of the shared coin into the section's 2D canvas.
// Scissoring keeps this pass independent of the fixed scene's CSS edge mask.
export function createAboutCoin(renderer: THREE.WebGLRenderer, geometry: THREE.BufferGeometry,
  material: THREE.MeshPhysicalMaterial, environment: THREE.Texture, wake: () => void) {
  const canvas = document.querySelector<HTMLCanvasElement>(".about-coin canvas");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;
  const scene = new THREE.Scene();
  scene.environment = environment;
  const gold = material.clone();
  gold.color.set("#e5b466");
  gold.emissiveIntensity = .62;
  const coin = new THREE.Mesh(geometry, gold);
  const camera = new THREE.OrthographicCamera(-1.08,1.08,1.08,-1.08,.1,10);
  camera.position.z = 4;
  const light = new THREE.DirectionalLight(0xffe5ad, 3);
  light.position.set(-2,3,4);
  scene.add(coin, light);
  let visible = false;
  let last = -1;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  observer.observe(canvas);
  const viewport = new THREE.Vector4();
  return {
    draw(time: number) {
      if (!visible) return false;
      if (time - last < 1 / 30) return true;
      last = time;
      coin.rotation.set(Math.PI / 2 - .2 + .1 * Math.sin(time * .6), .65 * Math.sin(time * .54), .08);
      renderer.getViewport(viewport);
      const size = Math.min(256, renderer.domElement.width, renderer.domElement.height);
      const units = size / renderer.getPixelRatio();
      renderer.setViewport(0, 0, units, units);
      renderer.setScissor(0, 0, units, units);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      context.clearRect(0, 0, 256, 256);
      context.drawImage(renderer.domElement, 0, renderer.domElement.height - size, size, size, 0, 0, 256, 256);
      renderer.setScissorTest(false);
      renderer.setViewport(viewport);
      if (!canvas.hasAttribute("data-ready")) canvas.setAttribute("data-ready", "");
      return true;
    },
    dispose() {
      observer.disconnect();
      gold.dispose();
    },
  };
}
