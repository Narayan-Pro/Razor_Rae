// The three turning objects on the home page boxes. One renderer draws them all, and copies each to its own canvas.
import * as THREE from "three";
import { glowing, solidWord } from "./shared/three/letters";
import { floodlitReflections } from "./shared/three/stage";
import { calm, paint, write } from "./shared/three/tools";

const gold = new THREE.MeshPhysicalMaterial({ color: "#ffb93c", metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
const steel = new THREE.MeshStandardMaterial({ color: "#d9e2ee", metalness: 1, roughness: 0.18 });
const dark = new THREE.MeshPhysicalMaterial({ color: "#0c1526", metalness: 0.5, roughness: 0.3, clearcoat: 1 });

function mesh(shape: THREE.BufferGeometry, look: THREE.Material, x = 0, y = 0, z = 0) {
  const made = new THREE.Mesh(shape, look);
  made.position.set(x, y, z);
  return made;
}

interface Icon { all: THREE.Group; turn: (time: number) => void }

function stopwatch(): Icon {
  const all = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(1, 1, 0.34, 72), gold);
  body.rotation.x = Math.PI / 2;
  const face = paint(512, 512, (c) => {
    const back = c.createRadialGradient(256, 256, 20, 256, 256, 256);
    back.addColorStop(0, "#13294d");
    back.addColorStop(1, "#060d1b");
    c.fillStyle = back;
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = i % 5 ? "#6f8db8" : "#ffffff";
      c.fillRect(i % 5 ? -2 : -5, -236, i % 5 ? 4 : 10, i % 5 ? 16 : 34);
      c.rotate(Math.PI / 30);
    }
    write(c, { text: "60", x: 0, y: 10, size: 230, room: 300, colour: "#ffffff", align: "center" });
  });
  const dial = mesh(new THREE.CircleGeometry(0.9, 64), new THREE.MeshBasicMaterial({ map: face }), 0, 0, 0.176);
  const lap = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.67, 64, 1, Math.PI / 2, -Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: "#ffa51e", side: THREE.DoubleSide }));
  lap.position.z = 0.182;
  const hand = new THREE.Group();
  hand.add(mesh(new THREE.BoxGeometry(0.035, 0.3, 0.02), new THREE.MeshBasicMaterial({ color: "#ff4a2e" }), 0, 0.7, 0));
  hand.position.z = 0.2;
  const rim = mesh(new THREE.TorusGeometry(0.96, 0.075, 20, 90), gold, 0, 0, 0.16);
  const glass = mesh(new THREE.SphereGeometry(2.4, 40, 12, 0, Math.PI * 2, 0, 0.385), new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.12, roughness: 0.02, clearcoat: 1 }), 0, 0, -2.02);
  glass.rotation.x = Math.PI / 2;
  const top = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 24), steel, 0, 1.12);
  const crown = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 28), gold, 0, 1.3);
  const side = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 20), steel, 0.79, 0.79);
  side.rotation.z = -Math.PI / 4;
  all.add(body, dial, lap, hand, rim, glass, top, crown, side);
  all.position.y = -0.14;
  return { all, turn: (time) => (hand.rotation.z = -time * 1.2) };
}

/** A shirt puffed out as if someone is wearing it. */
function shirt(colour: string, trim: string, words: string): THREE.Group {
  const size = 512;
  const cloth = paint(size, size, (c) => {
    c.translate(size / 2, size / 2);
    c.scale(5, 5);
    const outline = new Path2D("M-26-34-11-42Q0-32 11-42L26-34 47-8 31 4 25-3V44Q0 48-25 44V-3L-31 4-47-8Z");
    c.fillStyle = colour;
    c.fill(outline);
    c.save();
    c.clip(outline);
    c.fillStyle = trim;
    c.fill(new Path2D("M-26 38H26V48H-26ZM-50-10-44-14-27 7-33 12ZM50-10 44-14 27 7 33 12Z"));
    c.fillRect(-26, -20, 4, 60);
    c.fillRect(22, -20, 4, 60);
    c.restore();
    c.strokeStyle = trim;
    c.lineWidth = 3.4;
    c.stroke(new Path2D("M-12-42Q0-31 12-42"));
    write(c, { text: words, x: 0, y: 6, size: 40, room: 38, colour: "#ffffff", align: "center" });
  });
  // How far each point is from the edge gives the shape of the body inside.
  const c = (cloth.image as HTMLCanvasElement).getContext("2d")!;
  const dots = c.getImageData(0, 0, size, size).data;
  const small = 64, step = size / small;
  let soft = Array.from({ length: small * small }, (_, i) => dots[((Math.floor(i / small) * step + step / 2) * size + (i % small) * step + step / 2) * 4 + 3]! / 255);
  for (let round = 0; round < 7; round++) {
    soft = soft.map((_, i) => {
      const x = i % small, y = Math.floor(i / small);
      let sum = 0;
      for (const [across, down] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) sum += soft[Math.min(small - 1, Math.max(0, y + down)) * small + Math.min(small - 1, Math.max(0, x + across))]!;
      return sum / 5;
    });
  }
  const fabric = new THREE.MeshStandardMaterial({ map: cloth, alphaTest: 0.5, roughness: 0.62, side: THREE.DoubleSide });
  const both = new THREE.Group();
  for (const side of [1, -1]) {
    const shape = new THREE.PlaneGeometry(2.5, 2.5, small - 1, small - 1);
    const at = shape.attributes.position!;
    for (let i = 0; i < at.count; i++) {
      const puff = Math.max(0, soft[i]! - 0.45) / 0.55;
      const fold = Math.sin(at.getX(i) * 9 + at.getY(i) * 3) * 0.018 * puff;
      at.setZ(i, side * (Math.sqrt(puff) * 0.26 + fold));
    }
    shape.computeVertexNormals();
    both.add(new THREE.Mesh(shape, fabric));
  }
  return both;
}

function shirts(): Icon {
  const all = new THREE.Group();
  const front = shirt("#1c56c9", "#ffb93c", "?");
  const left = shirt("#c9242c", "#ffffff", "7"), right = shirt("#12814b", "#ffd257", "18");
  left.position.set(-0.98, 0.1, -0.7);
  right.position.set(0.98, 0.1, -0.7);
  left.scale.setScalar(0.82);
  right.scale.setScalar(0.82);
  left.rotation.y = 0.35;
  right.rotation.y = -0.35;
  front.position.set(0, -0.02, 0.25);
  all.add(front, left, right);
  all.scale.setScalar(0.96);
  return { all, turn: (time) => (front.rotation.z = Math.sin(time * 1.3) * 0.03) };
}

function trophy(): Icon {
  const all = new THREE.Group();
  const outline = [[0, -0.62], [0.13, -0.6], [0.11, -0.42], [0.15, -0.3], [0.42, -0.1], [0.62, 0.25], [0.7, 0.65], [0.72, 1.05], [0.78, 1.1], [0.72, 1.12], [0.66, 1.05], [0.6, 0.6], [0, 0.1]] as const;
  const cup = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90), 72), gold);
  gold.side = THREE.DoubleSide;
  all.add(cup);
  for (const side of [-1, 1]) {
    const bend = new THREE.CatmullRomCurve3([[0.66, 0.88], [1.02, 0.96], [1.16, 0.62], [0.95, 0.24], [0.52, 0.04]].map(([x, y]) => new THREE.Vector3(x! * side, y, 0)));
    all.add(new THREE.Mesh(new THREE.TubeGeometry(bend, 48, 0.055, 14), gold));
  }
  all.add(
    mesh(new THREE.TorusGeometry(0.15, 0.05, 14, 40).rotateX(Math.PI / 2), gold, 0, -0.42),
    mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.14, 48), gold, 0, -0.68),
    mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.4, 48), dark, 0, -0.94),
    mesh(new THREE.TorusGeometry(0.55, 0.025, 10, 60).rotateX(Math.PI / 2), gold, 0, -0.76),
  );
  const five = solidWord("5", 0.95, 0.14, glowing("#ffffff", "#2f7dff", 1.6, 0.66));
  five.position.set(0, 0.24, 0.76);
  five.rotation.x = -0.1;
  all.add(five);
  all.position.y = -0.03;
  return { all, turn: () => {} };
}

const MAKERS = { stopwatch, shirts, trophy };
export type IconName = keyof typeof MAKERS;

let renderer: THREE.WebGLRenderer | undefined;
const shown = new Set<(time: number) => void>();

function start(): THREE.WebGLRenderer {
  if (renderer) return renderer;
  const made = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  made.toneMapping = THREE.ACESFilmicToneMapping;
  made.setClearColor(0, 0);
  let last = 0;
  made.setAnimationLoop((now: number) => {
    // Thirty pictures a second is plenty for a slow turn.
    if (now - last < 30) return;
    last = now;
    for (const draw of shown) draw(now / 1000);
  });
  return (renderer = made);
}

/** Draws an icon on a canvas until the returned function is called. Fails if the device cannot draw 3D. */
export function showIcon(canvas: HTMLCanvasElement, name: IconName): () => void {
  const machine = start();
  const scene = new THREE.Scene();
  scene.environment = reflections ??= floodlitReflections(machine);
  scene.environmentIntensity = 1.15;
  const key = new THREE.DirectionalLight("#fff0d2", 2.6);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
  const { all, turn } = MAKERS[name]();
  scene.add(all);
  const c = canvas.getContext("2d")!;
  const box = canvas.closest("a") ?? canvas;
  let near = 0, over = false, visible = true;
  const enter = () => (over = true), leave = () => (over = false);
  box.addEventListener("pointerenter", enter);
  box.addEventListener("pointerleave", leave);
  const watch = new IntersectionObserver(([entry]) => (visible = entry!.isIntersecting));
  watch.observe(canvas);

  function draw(time: number) {
    if (!visible || !canvas.clientWidth) return;
    const dots = Math.min(2, devicePixelRatio);
    const width = Math.round(canvas.clientWidth * dots), height = Math.round(canvas.clientHeight * dots);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    machine.setPixelRatio(1);
    machine.setSize(width, height, false);
    near += ((over ? 1 : 0) - near) * 0.12;
    const wide = width / height;
    camera.aspect = wide;
    camera.position.z = Math.max(6.4, 7.6 / wide) - near * 0.6;
    camera.updateProjectionMatrix();
    const at = calm ? 0 : time;
    all.rotation.y = Math.sin(at * 0.8) * (0.4 + near * 0.25);
    all.rotation.x = Math.sin(at * 0.6) * 0.06;
    turn(at);
    machine.render(scene, camera);
    c.clearRect(0, 0, width, height);
    c.drawImage(machine.domElement, 0, 0);
  }
  shown.add(draw);
  return () => {
    shown.delete(draw);
    watch.disconnect();
    box.removeEventListener("pointerenter", enter);
    box.removeEventListener("pointerleave", leave);
  };
}

let reflections: THREE.Texture | undefined;
