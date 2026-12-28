// The realistic people, moved by recorded human motion. Blends the clips, turns the head, blinks and talks.
import { counted } from "./loading";
import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { Face } from "./plot";
import captainBrowsUrl from "./files/captain/brows.webp?url";
import captainHairUrl from "./files/captain/hair.webp?url";
import kitUrl from "./files/captain/outfit.jpg?url";
import kitFoldsUrl from "./files/captain/outfit_n.jpg?url";
import captainShoesUrl from "./files/captain/shoes.jpg?url";
import captainSkinUrl from "./files/captain/skin.jpg?url";
import captainLinesUrl from "./files/captain/skin_n.jpg?url";
import commentatorBrowsUrl from "./files/commentator/brows.webp?url";
import commentatorHairUrl from "./files/commentator/hair.webp?url";
import blazerUrl from "./files/commentator/outfit.jpg?url";
import blazerFoldsUrl from "./files/commentator/outfit_n.jpg?url";
import commentatorShoesUrl from "./files/commentator/shoes.jpg?url";
import commentatorSkinUrl from "./files/commentator/skin.jpg?url";
import commentatorLinesUrl from "./files/commentator/skin_n.jpg?url";
import ownerBrowsUrl from "./files/owner/brows.webp?url";
import midnightUrl from "./files/owner/outfit.jpg?url";
import midnightFoldsUrl from "./files/owner/outfit_n.jpg?url";
import ownerShoesUrl from "./files/owner/shoes.jpg?url";
import ownerSkinUrl from "./files/owner/skin.jpg?url";
import ownerLinesUrl from "./files/owner/skin_n.jpg?url";
import curatorBrowsUrl from "./files/curator/brows.webp?url";
import curatorHairUrl from "./files/curator/hair.webp?url";
import suitUrl from "./files/curator/outfit.jpg?url";
import suitFoldsUrl from "./files/curator/outfit_n.jpg?url";
import curatorShoesUrl from "./files/curator/shoes.jpg?url";
import curatorSkinUrl from "./files/curator/skin.jpg?url";
import curatorLinesUrl from "./files/curator/skin_n.jpg?url";
import groundsmanBrowsUrl from "./files/groundsman/brows.webp?url";
import groundsmanHairUrl from "./files/groundsman/hair.webp?url";
import overallsUrl from "./files/groundsman/outfit.jpg?url";
import overallsFoldsUrl from "./files/groundsman/outfit_n.jpg?url";
import groundsmanShoesUrl from "./files/groundsman/shoes.jpg?url";
import groundsmanSkinUrl from "./files/groundsman/skin.jpg?url";
import groundsmanLinesUrl from "./files/groundsman/skin_n.jpg?url";
import bandUrl from "./files/rae/band.jpg?url";
import bandLoopsUrl from "./files/rae/band_n.jpg?url";
import beardUrl from "./files/rae/beard.webp?url";
import browsUrl from "./files/rae/brows.webp?url";
import eyesUrl from "./files/rae/eyes.webp?url";
import lashesUrl from "./files/rae/lashes.webp?url";
import shoesUrl from "./files/rae/shoes.jpg?url";
import skinUrl from "./files/rae/skin.jpg?url";
import skinBumpsUrl from "./files/rae/skin_n.jpg?url";
import teethUrl from "./files/rae/teeth.jpg?url";
import whitesUrl from "./files/rae/whites.jpg?url";
import whitesFoldsUrl from "./files/rae/whites_n.jpg?url";

interface Look {
  map?: string;
  bumps?: string;
  bumpiness?: number;
  roughness: number;
  metalness?: number;
  cutOut?: number;
  tint?: number;
  /** The picture is small and goes round again, like the towelling of the headband. */
  repeats?: boolean;
}

/** The parts of each model and what they are made of. */
export const RAE: Record<string, Look> = {
  skin: { map: skinUrl, bumps: skinBumpsUrl, bumpiness: 0.45, roughness: 0.56 },
  outfit: { map: whitesUrl, bumps: whitesFoldsUrl, bumpiness: 1, roughness: 0.92 },
  shoes: { map: shoesUrl, roughness: 0.6 },
  eyes: { map: eyesUrl, roughness: 0.12, cutOut: 0.3 },
  teeth: { map: teethUrl, roughness: 0.35 },
  brows: { map: browsUrl, roughness: 0.8, cutOut: 0.35 },
  lashes: { map: lashesUrl, roughness: 0.8, cutOut: 0.35 },
  beard: { map: beardUrl, roughness: 0.85, cutOut: 0.4 },
  band: { map: bandUrl, bumps: bandLoopsUrl, bumpiness: 0.9, roughness: 0.97, repeats: true },
};
export const MEHRA: Record<string, Look> = {
  skin: { map: curatorSkinUrl, bumps: curatorLinesUrl, bumpiness: 0.6, roughness: 0.6 },
  outfit: { map: suitUrl, bumps: suitFoldsUrl, bumpiness: 0.7, roughness: 0.95 },
  shoes: { map: curatorShoesUrl, roughness: 0.45 },
  eyes: RAE.eyes!,
  teeth: RAE.teeth!,
  brows: { map: curatorBrowsUrl, roughness: 0.8, cutOut: 0.35 },
  lashes: RAE.lashes!,
  hair: { map: curatorHairUrl, roughness: 0.8, cutOut: 0.55 },
  glasses: { roughness: 0.35, metalness: 0.8, tint: 0x4a3a28 },
};
export const DAS: Record<string, Look> = {
  skin: { map: groundsmanSkinUrl, bumps: groundsmanLinesUrl, bumpiness: 0.6, roughness: 0.62 },
  outfit: { map: overallsUrl, bumps: overallsFoldsUrl, bumpiness: 0.9, roughness: 0.95 },
  shoes: { map: groundsmanShoesUrl, roughness: 0.75 },
  eyes: RAE.eyes!,
  teeth: RAE.teeth!,
  brows: { map: groundsmanBrowsUrl, roughness: 0.8, cutOut: 0.35 },
  lashes: RAE.lashes!,
  hair: { map: groundsmanHairUrl, roughness: 0.85, cutOut: 0.5 },
};
export const SETHI: Record<string, Look> = {
  skin: { map: captainSkinUrl, bumps: captainLinesUrl, bumpiness: 0.5, roughness: 0.56 },
  outfit: { map: kitUrl, bumps: kitFoldsUrl, bumpiness: 0.7, roughness: 0.9 },
  shoes: { map: captainShoesUrl, roughness: 0.6 },
  eyes: RAE.eyes!,
  teeth: RAE.teeth!,
  brows: { map: captainBrowsUrl, roughness: 0.8, cutOut: 0.35 },
  lashes: RAE.lashes!,
  hair: { map: captainHairUrl, roughness: 0.7, cutOut: 0.55 },
};
export const WALIA: Record<string, Look> = {
  skin: { map: commentatorSkinUrl, bumps: commentatorLinesUrl, bumpiness: 0.55, roughness: 0.58 },
  outfit: { map: blazerUrl, bumps: blazerFoldsUrl, bumpiness: 0.7, roughness: 0.95 },
  shoes: { map: commentatorShoesUrl, roughness: 0.45 },
  eyes: RAE.eyes!,
  teeth: RAE.teeth!,
  brows: { map: commentatorBrowsUrl, roughness: 0.8, cutOut: 0.35 },
  lashes: RAE.lashes!,
  hair: { map: commentatorHairUrl, roughness: 0.75, cutOut: 0.55 },
  headset: { roughness: 0.5, tint: 0x1b1d20 },
};
export const BHANDARI: Record<string, Look> = {
  skin: { map: ownerSkinUrl, bumps: ownerLinesUrl, bumpiness: 0.55, roughness: 0.55 },
  outfit: { map: midnightUrl, bumps: midnightFoldsUrl, bumpiness: 0.7, roughness: 0.9 },
  shoes: { map: ownerShoesUrl, roughness: 0.4 },
  eyes: RAE.eyes!,
  teeth: RAE.teeth!,
  brows: { map: ownerBrowsUrl, roughness: 0.8, cutOut: 0.35 },
  lashes: RAE.lashes!,
};
export type Looks = Map<string, THREE.MeshStandardMaterial>;

export async function loadLooks(parts: Record<string, Look>): Promise<Looks> {
  const pictures = new THREE.TextureLoader();
  const load = async (url: string, colour: boolean, repeats = false) => {
    const picture = await counted(pictures.loadAsync(url));
    picture.flipY = false;
    picture.anisotropy = 8;
    if (repeats) picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
    if (colour) picture.colorSpace = THREE.SRGBColorSpace;
    return picture;
  };
  return new Map(
    await Promise.all(
      Object.entries(parts).map(async ([part, look]) => {
        const [map, normalMap] = await Promise.all([look.map ? load(look.map, true, look.repeats) : null, look.bumps ? load(look.bumps, false, look.repeats) : null]);
        const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: look.roughness, metalness: look.metalness ?? 0, color: look.tint ?? 0xffffff });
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
  worried: { brows: 0.7, open: 0.08 },
  stern: { frown: 0.8 },
};

/** How far the walking recording travels in one full pair of steps, in metres. */
export const STRIDE = 1.738;
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

export class Person {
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
  private blinkAt = 2;
  private q = new THREE.Quaternion();
  private r = new THREE.Quaternion();
  private p = new THREE.Quaternion();

  /** Not everyone knows every movement, but everyone can stand. */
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
      mesh.castShadow = !["brows", "lashes", "beard", "eyes", "teeth", "glasses"].includes(mesh.name);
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
      if (!clip && name === "stand") throw new Error("The model cannot stand");
      if (!clip) continue;
      const action = this.mixer.clipAction(clip).play();
      if (name === "walk") action.timeScale = 0;
      else if (calm) action.timeScale = 0;
      else if (name === "crouch" || name === "cheer" || name === "proud") action.timeScale = 0.55;
      // Nobody sways in step with anybody else.
      if (name !== "walk" && !calm) action.time = Math.random() * clip.duration;
      this.clips.set(name, { action, share: name === "stand" ? 1 : 0 });
    }
    this.update(0.001, 0);
  }

  setFace(face: Face) {
    this.face = face;
  }

  /** How loud this person's voice is right now, from 0 to 1, or null when they are not speaking. */
  voice: number | null = null;

  update(dt: number, moved: number) {
    this.time += dt;
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const walking = moved > 0;
    this.walked += moved;

    const wanted: Clip = walking ? "walk" : this.mood === "rest" ? "stand" : this.mood;
    const now = this.clips.has(wanted) ? wanted : "stand";
    let sum = 0;
    for (const [name, clip] of this.clips) {
      clip.share += ((name === now ? 1 : 0) - clip.share) * ease(walking ? 11 : 5);
      if (clip.share < 0.002) clip.share = 0;
      sum += clip.share;
    }
    for (const { action, share } of this.clips.values()) action.setEffectiveWeight(share / sum);
    // The legs follow the ground covered, so the feet do not slide.
    const walk = this.clips.get("walk")?.action;
    if (walk) walk.time = ((this.walked / STRIDE) % 1) * walk.getClip().duration;
    this.mixer.update(dt);

    this.looking.side += ((walking ? 0 : this.glance.side) - this.looking.side) * ease(5);
    this.looking.down += ((walking || this.mood === "crouch" ? 0 : this.glance.down) - this.looking.down) * ease(5);
    this.group.updateMatrixWorld(true);
    this.look(this.neck, 0.4);
    this.look(this.head, 0.6);
    this.feel(ease);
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

  private feel(ease: (rate: number) => number) {
    const goal = { smile: 0, open: 0, brows: 0, frown: 0, blink: 0, ...FACES[this.face] };
    if (this.mood === "think" || this.mood === "crouch") goal.frown = this.face === "smirk" ? 0.45 : 0;
    if (this.voice !== null) {
      goal.open = 0.05 + 0.5 * this.voice;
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
