// Draws a 3D scene with glow around its brightest parts, and keeps it smooth on slow devices.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/** Drawing fewer dots is tried first. The last step also turns the glow off. */
const DETAIL = [1, 0.8, 0.6, 0.6];
/** A frame slower than this, in seconds, counts as slow. */
const SLOW = 0.03;

interface Options { glow: number; toneMapping: THREE.ToneMapping }

/** Fails if the device cannot draw 3D. */
export function makeStage(canvas: HTMLCanvasElement, scene: THREE.Scene, camera: THREE.PerspectiveCamera, { glow, toneMapping }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.toneMapping = toneMapping;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  // Only colours brighter than white glow, so photos and words stay sharp.
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), glow, 0.55, 1);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let width = 1, height = 1, step = 0, slow = 0, before = performance.now();

  function resize(nextWidth: number, nextHeight: number) {
    width = Math.max(1, nextWidth);
    height = Math.max(1, nextHeight);
    const dots = Math.min(devicePixelRatio, width > 900 ? 1.5 : 1.75) * DETAIL[step]!;
    renderer.setPixelRatio(dots);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(dots);
    composer.setSize(width, height);
    bloom.enabled = step < DETAIL.length - 1;
  }

  return {
    renderer,
    bloom,
    resize,
    /** Calls "update" before each frame, with the seconds since the last one. If it returns false, nothing is drawn. */
    start(update: (passed: number) => boolean) {
      renderer.setAnimationLoop((now: number) => {
        const passed = Math.min(0.05, Math.max(0, now - before) / 1000);
        before = now;
        if (!update(passed)) return;
        composer.render(passed);
        slow = passed > SLOW ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 45 && step < DETAIL.length - 1) {
          step++;
          slow = 0;
          resize(width, height);
        }
      });
    },
    stop() {
      renderer.setAnimationLoop(null);
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** Light and reflections for shiny things: a dark evening with rows of floodlights. No download needed. */
export function floodlitReflections(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#0a1426");
  const panel = (colour: string, power: number, x: number, y: number, z: number, wide: number, high: number) => {
    const light = new THREE.Mesh(
      new THREE.PlaneGeometry(wide, high),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    light.position.set(x, y, z);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  for (const x of [-9, -3, 3, 9]) panel("#fff4dc", 14, x, 7, 6, 2.6, 1.1);
  for (const x of [-10, 10]) panel("#bcd6ff", 9, x, 3, -4, 1.6, 5);
  panel("#fff1d6", 5, 0, 10, 0, 8, 2);
  panel("#2f7d3a", 0.5, 0, -6, 0, 30, 30);
  panel("#ffb648", 2.2, 0, 0.5, 11, 18, 0.7);
  const maker = new THREE.PMREMGenerator(renderer);
  const picture = maker.fromScene(room, 0.02).texture;
  maker.dispose();
  return picture;
}
