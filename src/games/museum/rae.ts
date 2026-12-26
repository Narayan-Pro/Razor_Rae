// Razor Rae: the 3D model, its fur beard, and how it stands, walks, looks and talks.
import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { Face } from "./plot";

const FACES: Face[] = ["smirk", "oh", "grin"];
const SKIN = /^(head|arm|hand)/;

/** Short hairs, drawn as thin layers of dots that sit one above the other. */
function furBeard(skin: THREE.SkinnedMesh, head: THREE.Vector3): THREE.Mesh {
  const LAYERS = 9;
  const from = skin.geometry;
  const place = from.getAttribute("position");
  const normal = from.getAttribute("normal");
  const colour = from.getAttribute("color");
  const count = place.count;
  const position = new Float32Array(count * LAYERS * 3);
  const normals = new Float32Array(count * LAYERS * 3);
  const root = new Float32Array(count * LAYERS * 3);
  const hair = new Float32Array(count * LAYERS * 2);
  const index: number[] = [];
  const faces = Array.from(from.index!.array);
  const n = new THREE.Vector3();
  for (let layer = 0; layer < LAYERS; layer++) {
    const up = (layer + 1) / LAYERS;
    for (let i = 0; i < count; i++) {
      const k = layer * count + i;
      const thick = colour.getW(i);
      n.fromBufferAttribute(normal, i).normalize();
      const length = 0.019 * up * (0.35 + 0.65 * thick);
      const p = [place.getX(i) - head.x, place.getY(i) - head.y, place.getZ(i) - head.z];
      root.set(p, k * 3);
      position.set([p[0]! + n.x * length, p[1]! + n.y * length - up * up * 0.009, p[2]! + n.z * length], k * 3);
      normals.set([n.x, n.y, n.z], k * 3);
      hair.set([up, thick], k * 2);
    }
    for (const v of faces) index.push(layer * count + v);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("root", new THREE.BufferAttribute(root, 3));
  geometry.setAttribute("hair", new THREE.BufferAttribute(hair, 2));
  geometry.setIndex(index);
  const material = new THREE.MeshStandardMaterial({ color: 0x4a2c1e, roughness: 0.65 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 root;\nattribute vec2 hair;\nvarying vec3 vRoot;\nvarying vec2 vHair;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoot = root;\nvHair = hair;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRoot;\nvarying vec2 vHair;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 at = vRoot * 330.0;
        vec3 cell = floor(at);
        float pick = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))) * 43758.55);
        float tall = pick * (0.25 + 0.75 * vHair.y);
        if (vHair.x > 0.12 && (vHair.x > tall + 0.12 || length(fract(at) - 0.5) > 0.72 - 0.42 * vHair.x)) discard;
        diffuseColor.rgb *= (0.45 + 0.75 * vHair.x) * (0.75 + 0.6 * fract(pick * 7.3));`,
      );
  };
  return new THREE.Mesh(geometry, material);
}

/**
 * Draws the trim on the whites. The model stores how far each point is from each line of trim,
 * so the lines stay sharp however close the camera comes.
 */
function paintWhites(material: THREE.MeshStandardMaterial, part: "shirt" | "pants") {
  const paint = {
    shirt: `
      vec3 far = (vColor.rgb - 0.5) * 0.2;
      float onSleeve = 1.0 - line(far.r - 0.02);
      float piping = band(far.r, 0.0135, 0.0185) * (1.0 - line(far.g + 0.06));
      float cuff = band(far.g, -0.0195, -0.0075) * onSleeve;
      float cuffGold = band(far.g, -0.0285, -0.0235) * onSleeve;
      float opening = 1.0 - line(far.b);
      cloth = mix(cloth, green, max(max(piping, cuff), opening));
      cloth = mix(cloth, vec3(0.80, 0.44, 0.09), cuffGold);
      for (int i = 0; i < 3; i++) {
        float button = length(vRest.xy - vec2(0.0, 1.425 - 0.036 * float(i)));
        cloth = mix(cloth, green, (1.0 - line(button - 0.006)) * step(0.0, vRest.z));
      }`,
    pants: `
      cloth = mix(cloth, green, 1.0 - line(vColor.r * 2.0 - 0.085));
      cloth = mix(cloth, vec3(0.40, 0.06, 0.045), 0.38 * vColor.g);`,
  }[part];
  material.customProgramCacheKey = () => part;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vRest;
        float line(float at) { float soft = max(fwidth(at), 1e-5); return smoothstep(-soft, soft, at); }
        float band(float at, float low, float high) { return line(at - low) * (1.0 - line(at - high)); }`,
      )
      .replace(
        "#include <color_fragment>",
        `vec3 cloth = vec3(0.86, 0.835, 0.75);
        const vec3 green = vec3(0.012, 0.085, 0.052);
        ${paint}
        diffuseColor.rgb = cloth;`,
      );
  };
}

/** Every number that shapes a pose. Rae moves smoothly from one set of numbers to the next. */
const REST = { lean: 0, turn: 0, nod: 0, look: 0, crouch: 0, rightUp: 0, rightIn: 0, rightBend: 0.22, leftUp: 0, leftIn: 0, leftBend: 0.22 };
type Pose = typeof REST;

const THINK: Partial<Pose> = { rightUp: 1.05, rightIn: 0.8, rightBend: 1.45, leftUp: 0.1, leftBend: 0.5, nod: 0.06 };
const CROUCH: Partial<Pose> = { crouch: 0.95, lean: 0.42, nod: -0.08, rightUp: 0.9, rightBend: 0.7, leftUp: 0.55, leftBend: 0.9 };

export type Mood = "rest" | "think" | "crouch" | "cheer";
const CHEER: Partial<Pose> = { rightUp: 1.35, rightIn: -0.7, rightBend: 1.35, leftUp: 1.35, leftIn: -0.7, leftBend: 1.35, lean: -0.08, nod: -0.12 };
const MOODS: Record<Mood, Partial<Pose>> = { rest: {}, think: THINK, crouch: CROUCH, cheer: CHEER };

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
/** How far from the body the limbs were modelled, taken away again when Rae stands. */
const ARM_OUT = 0.56;
const LEG_OUT = 0.1;
/** One full pair of steps, in metres. */
const STRIDE = 1.5;

export class Rae {
  readonly group = new THREE.Group();
  mood: Mood = "rest";
  /** Radians to turn the head, from straight ahead. */
  glance = { side: 0, down: 0 };
  private bones = new Map<string, THREE.Bone>();
  private parts = new Map<Face, THREE.Object3D[]>();
  private pose: Pose = { ...REST };
  private hipsHeight: number;
  private walked = 0;
  private pace = 0;
  private time = 0;
  private face: Face = "smirk";
  private talkUntil = 0;
  private q = new THREE.Quaternion();
  private r = new THREE.Quaternion();

  constructor(gltf: GLTF, private calm: boolean) {
    this.group.add(gltf.scene);
    FACES.forEach((face) => this.parts.set(face, []));
    gltf.scene.updateMatrixWorld(true);
    const meshes: THREE.SkinnedMesh[] = [];
    gltf.scene.traverse((node) => {
      if ((node as THREE.Bone).isBone) this.bones.set(node.name, node as THREE.Bone);
      if ((node as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(node as THREE.SkinnedMesh);
    });
    const headAt = this.bone("head").getWorldPosition(new THREE.Vector3());
    for (const mesh of meshes) {
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.roughness = mesh.name.startsWith("eye") ? 0.08 : mesh.name.startsWith("teeth") ? 0.25 : mesh.name.startsWith("shoe") ? 0.4 : SKIN.test(mesh.name) ? 0.52 : 0.9;
      if (mesh.name === "shirt" || mesh.name === "pants") paintWhites(material, mesh.name);
      if (/^(shirt|pants|collar)/.test(mesh.name)) material.side = THREE.DoubleSide;
      const face = FACES.find((name) => mesh.name.endsWith(`_${name}`));
      if (!face) continue;
      if (mesh.name.startsWith("beard")) {
        const fur = furBeard(mesh, headAt);
        this.bone("head").add(fur);
        this.parts.get(face)!.push(fur);
        mesh.removeFromParent();
      } else this.parts.get(face)!.push(mesh);
    }
    this.hipsHeight = this.bone("hips").position.y;
    this.show("smirk");
    this.apply();
  }

  private bone(name: string): THREE.Bone {
    const bone = this.bones.get(name);
    if (!bone) throw new Error(`The model has no bone called ${name}`);
    return bone;
  }

  private show(face: Face) {
    for (const [name, parts] of this.parts) for (const part of parts) part.visible = name === face;
  }

  setFace(face: Face) {
    this.face = face;
    this.show(face);
  }

  /** Moves the mouth for about as long as the line takes to say. */
  talk(words: string) {
    this.talkUntil = this.calm ? 0 : this.time + Math.min(3.2, 0.5 + words.length * 0.035);
  }

  hush() {
    this.talkUntil = 0;
    this.show(this.face);
  }

  update(dt: number, moved: number) {
    this.time += dt;
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    this.pace += (Math.min(1, moved / dt / 1.2) - this.pace) * ease(12);
    this.walked += moved;
    const walking = moved > 0;
    const goal: Pose = { ...REST, ...(walking ? {} : MOODS[this.mood]) };
    goal.look = walking ? 0 : this.glance.side;
    goal.nod += walking ? 0 : this.glance.down;
    for (const key of Object.keys(REST) as (keyof Pose)[]) this.pose[key] += (goal[key] - this.pose[key]) * ease(walking ? 10 : 6);

    if (this.talkUntil) {
      const talking = this.time < this.talkUntil;
      const open = Math.sin(this.time * 19) + Math.sin(this.time * 11.3) > 0.35;
      this.show(talking ? (open ? "oh" : "smirk") : this.face);
      if (!talking) this.talkUntil = 0;
    }
    this.apply();
  }

  private turn(name: string, x: number, y = 0, z = 0) {
    this.q.setFromAxisAngle(X, x);
    if (y) this.q.premultiply(this.r.setFromAxisAngle(Y, y));
    if (z) this.q.multiply(this.r.setFromAxisAngle(Z, z));
    this.bone(name).quaternion.copy(this.q);
  }

  private apply() {
    const { pose: p, pace } = this;
    const step = (this.walked / STRIDE) * Math.PI * 2;
    const swing = Math.sin(step) * pace;
    const breath = this.calm ? 0 : Math.sin(this.time * 1.7) * 0.012 * (1 - pace);
    const talk = this.talkUntil ? Math.sin(this.time * 5.1) * 0.035 : 0;

    const legs = 0.875;
    const hips = this.bone("hips");
    hips.position.y = this.hipsHeight - legs * (1 - Math.cos(p.crouch)) - Math.abs(Math.sin(step)) * 0.035 * pace;
    this.turn("hips", 0, swing * 0.1, Math.cos(step) * 0.02 * pace);
    this.turn("spine", p.lean * 0.55 + 0.04 * pace + breath, -swing * 0.1);
    this.turn("chest", p.lean * 0.45 + breath, p.turn - swing * 0.12);
    this.turn("head", p.nod - p.lean * 0.6 - 0.03 * pace + talk, p.look * 0.85 + swing * 0.1);
    for (const side of ["L", "R"] as const) {
      const sign = side === "L" ? 1 : -1;
      const forward = swing * sign;
      // The knee bends most while the foot swings through.
      const lift = Math.max(0, Math.cos(step) * sign) * pace;
      const crouch = p.crouch * (side === "L" ? 1 : 0.94);
      this.turn(`thigh${side}`, -forward * 0.5 - lift * 0.22 - crouch, 0, sign * (0.1 * p.crouch - LEG_OUT));
      this.turn(`shin${side}`, lift * 0.85 + Math.max(0, -forward) * 0.18 + crouch * 2);
      this.turn(`foot${side}`, forward * 0.32 - lift * 0.35 - crouch, 0, sign * LEG_OUT);
      const up = side === "L" ? p.leftUp : p.rightUp;
      const bend = side === "L" ? p.leftBend : p.rightBend;
      const inward = side === "L" ? p.leftIn : p.rightIn;
      const hang = -sign * ARM_OUT;
      this.turn(`arm${side}`, forward * 0.55 - up - breath * 2, 0, hang);
      // The arms were modelled held out to the sides, so undo that before bending the elbow.
      this.turn(`fore${side}`, -bend - Math.max(0, forward) * 0.35 - 0.15 * pace, -sign * inward, hang);
      this.bone(`fore${side}`).quaternion.premultiply(this.q.setFromAxisAngle(Z, -hang));
      // Turn the eyes a little back towards the viewer, or only the whites show from the side.
      this.turn(`eye${side}`, p.nod * 0.25, -p.look * 0.3);
    }
  }
}
