// Rae: a realistic person, moved by recorded human motion. Blends the clips, turns the head, blinks and talks.
import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { Face } from "./plot";
import browsUrl from "./files/rae/brows.webp?url";
import eyesUrl from "./files/rae/eyes.webp?url";
import hairUrl from "./files/rae/hair.webp?url";
import lashesUrl from "./files/rae/lashes.webp?url";
import shoesUrl from "./files/rae/shoes.jpg?url";
import skinUrl from "./files/rae/skin.jpg?url";
import skinBumpsUrl from "./files/rae/skin_n.jpg?url";
import teethUrl from "./files/rae/teeth.jpg?url";
import whitesUrl from "./files/rae/whites.jpg?url";
import whitesFoldsUrl from "./files/rae/whites_n.jpg?url";

/** The parts of the model and what each is made of. */
const LOOKS: Record<string, { map: string; bumps?: string; bumpiness?: number; roughness: number; cutOut?: number; tint?: number }> = {
  skin: { map: skinUrl, bumps: skinBumpsUrl, bumpiness: 0.45, roughness: 0.56 },
  outfit: { map: whitesUrl, bumps: whitesFoldsUrl, bumpiness: 1, roughness: 0.92 },
  shoes: { map: shoesUrl, roughness: 0.6 },
  eyes: { map: eyesUrl, roughness: 0.12, cutOut: 0.3 },
  teeth: { map: teethUrl, roughness: 0.35 },
  brows: { map: browsUrl, roughness: 0.8, cutOut: 0.35 },
  lashes: { map: lashesUrl, roughness: 0.8, cutOut: 0.35 },
  hair: { map: hairUrl, roughness: 0.78, cutOut: 0.55, tint: 0x9c8c80 },
};
export type Looks = Map<string, THREE.MeshStandardMaterial>;

export async function loadLooks(): Promise<Looks> {
  const pictures = new THREE.TextureLoader();
  const load = async (url: string, colour: boolean) => {
    const picture = await pictures.loadAsync(url);
    picture.flipY = false;
    picture.anisotropy = 8;
    if (colour) picture.colorSpace = THREE.SRGBColorSpace;
    return picture;
  };
  return new Map(
    await Promise.all(
      Object.entries(LOOKS).map(async ([part, look]) => {
        const [map, normalMap] = await Promise.all([load(look.map, true), look.bumps ? load(look.bumps, false) : null]);
        const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: look.roughness, color: look.tint ?? 0xffffff });
        if (look.bumpiness) material.normalScale.setScalar(look.bumpiness);
        if (look.cutOut) Object.assign(material, { alphaTest: look.cutOut, alphaToCoverage: true });
        if (part === "hair" || part === "outfit" || part === "lashes") material.side = THREE.DoubleSide;
        return [part, material] as const;
      }),
    ),
  );
}

/** The thin ends of the hair, drawn see-through over the solid part so the hairline is not a hard edge. */
function softEdge(hair: THREE.SkinnedMesh, look: THREE.MeshStandardMaterial): THREE.SkinnedMesh {
  const ends = hair.clone();
  const material = look.clone();
  Object.assign(material, { transparent: true, depthWrite: false, alphaTest: 0.03, alphaToCoverage: false });
  ends.name = "hair-ends";
  ends.material = material;
  ends.castShadow = false;
  ends.renderOrder = 1;
  return ends;
}

export type Mood = "rest" | "think" | "crouch" | "cheer" | "proud";
type Clip = Exclude<Mood, "rest"> | "stand" | "walk";
const CLIPS: Clip[] = ["stand", "walk", "think", "crouch", "cheer", "proud"];

type Feature = "smile" | "open" | "brows" | "frown" | "blink";
const FEATURES: Feature[] = ["smile", "open", "brows", "frown", "blink"];
const FACES: Record<Face, Partial<Record<Feature, number>>> = {
  smirk: { smile: 0.22 },
  oh: { open: 0.28, brows: 0.85 },
  grin: { smile: 1, open: 0.16, brows: 0.25 },
};

/** How far the walking recording travels in one full pair of steps, in metres. */
const STRIDE = 1.738;
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

export class Rae {
  readonly group = new THREE.Group();
  mood: Mood = "rest";
  /** Radians to turn the head, from straight ahead. */
  glance = { side: 0, down: 0 };
  private mixer: THREE.AnimationMixer;
  private clips = new Map<Clip, { action: THREE.AnimationAction; share: number }>();
  private neck: THREE.Object3D;
  private head: THREE.Object3D;
  private faces: THREE.Mesh[] = [];
  private shown: Record<Feature, number> = { smile: 0.22, open: 0, brows: 0, frown: 0, blink: 0 };
  private looking = { side: 0, down: 0 };
  private walked = 0;
  private time = 0;
  private face: Face = "smirk";
  private talkUntil = 0;
  private blinkAt = 2;
  private q = new THREE.Quaternion();
  private r = new THREE.Quaternion();
  private p = new THREE.Quaternion();

  constructor(gltf: GLTF, looks: Looks, private calm: boolean) {
    this.group.add(gltf.scene);
    const meshes: THREE.SkinnedMesh[] = [];
    gltf.scene.traverse((node) => {
      if ((node as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(node as THREE.SkinnedMesh);
    });
    for (const mesh of meshes) {
      const look = looks.get(mesh.name);
      if (!look) throw new Error(`Nothing says what ${mesh.name} looks like`);
      mesh.material = look;
      mesh.castShadow = !["brows", "lashes", "eyes", "teeth"].includes(mesh.name);
      mesh.receiveShadow = mesh.name === "skin" || mesh.name === "outfit";
      mesh.frustumCulled = false;
      if (mesh.morphTargetDictionary) this.faces.push(mesh);
      if (mesh.name === "hair") mesh.parent!.add(softEdge(mesh, look));
    }
    const bone = (name: string) => {
      const found = gltf.scene.getObjectByName(name);
      if (!found) throw new Error(`The model has no bone called ${name}`);
      return found;
    };
    this.neck = bone("neck_01");
    this.head = bone("head");
    this.mixer = new THREE.AnimationMixer(gltf.scene);
    for (const name of CLIPS) {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name);
      if (!clip) throw new Error(`The model has no movement called ${name}`);
      const action = this.mixer.clipAction(clip).play();
      if (name === "walk") action.timeScale = 0;
      else if (calm) action.timeScale = 0;
      else if (name === "crouch" || name === "cheer" || name === "proud") action.timeScale = 0.55;
      this.clips.set(name, { action, share: name === "stand" ? 1 : 0 });
    }
    this.update(0.001, 0);
  }

  setFace(face: Face) {
    this.face = face;
  }

  /** Moves the mouth for about as long as the line takes to say. */
  talk(words: string) {
    this.talkUntil = this.calm ? 0 : this.time + Math.min(3.2, 0.5 + words.length * 0.035);
  }

  hush() {
    this.talkUntil = 0;
  }

  update(dt: number, moved: number) {
    this.time += dt;
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const walking = moved > 0;
    const talking = this.time < this.talkUntil;
    this.walked += moved;

    const now: Clip = walking ? "walk" : this.mood === "rest" ? "stand" : this.mood;
    let sum = 0;
    for (const [name, clip] of this.clips) {
      clip.share += ((name === now ? 1 : 0) - clip.share) * ease(walking ? 11 : 5);
      if (clip.share < 0.002) clip.share = 0;
      sum += clip.share;
    }
    for (const { action, share } of this.clips.values()) action.setEffectiveWeight(share / sum);
    // The legs follow the ground covered, so the feet do not slide.
    const walk = this.clips.get("walk")!.action;
    walk.time = ((this.walked / STRIDE) % 1) * walk.getClip().duration;
    this.mixer.update(dt);

    this.looking.side += ((walking ? 0 : this.glance.side) - this.looking.side) * ease(5);
    this.looking.down += ((walking || this.mood === "crouch" ? 0 : this.glance.down) - this.looking.down) * ease(5);
    this.group.updateMatrixWorld(true);
    this.look(this.neck, 0.4);
    this.look(this.head, 0.6);
    this.feel(talking, ease);
  }

  /** Turns one bone by a share of the glance, measured from the way the whole body faces. */
  private look(bone: THREE.Object3D, share: number) {
    const parent = bone.parent!;
    parent.updateWorldMatrix(true, false);
    parent.getWorldQuaternion(this.p);
    this.q.copy(this.group.quaternion).invert().multiply(this.p);
    this.r.setFromAxisAngle(Y, this.looking.side * share).multiply(this.p.setFromAxisAngle(X, this.looking.down * share));
    bone.quaternion.premultiply(this.q).premultiply(this.r).premultiply(this.q.invert());
  }

  private feel(talking: boolean, ease: (rate: number) => number) {
    const goal = { smile: 0, open: 0, brows: 0, frown: 0, blink: 0, ...FACES[this.face] };
    if (this.mood === "think" || this.mood === "crouch") goal.frown = this.face === "smirk" ? 0.45 : 0;
    if (talking) {
      goal.open = 0.12 + 0.34 * Math.max(0, Math.sin(this.time * 17) * 0.6 + Math.sin(this.time * 10.3) * 0.6);
      goal.smile *= 0.6;
    }
    for (const name of FEATURES) this.shown[name] += (goal[name] - this.shown[name]) * ease(name === "open" ? 26 : 8);
    if (!this.calm) {
      const since = this.time - this.blinkAt;
      this.shown.blink = since < 0 ? 0 : Math.max(0, 1 - Math.abs(since / 0.08 - 1));
      if (since > 0.16) this.blinkAt = this.time + 1.8 + Math.random() * 3.4;
    }
    for (const mesh of this.faces)
      for (const name of FEATURES) mesh.morphTargetInfluences![mesh.morphTargetDictionary![name]!] = this.shown[name];
  }
}
