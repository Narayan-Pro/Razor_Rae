// The museum, the tunnel, the dressing room, the press box, the owner's suite and the records room in 3D: the baked rooms, the lights on Rae, the camera and the walking.
import { counted } from "./loading";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import captainUrl from "./files/captain.glb?url";
import commentatorUrl from "./files/commentator.glb?url";
import curatorUrl from "./files/curator.glb?url";
import dressingFloorUrl from "./files/dressing-floor.jpg";
import dressingPropsUrl from "./files/dressing-props.jpg";
import dressingWallsUrl from "./files/dressing-walls.jpg";
import dressingUrl from "./files/dressing.glb?url";
import ownerUrl from "./files/owner.glb?url";
import groundsmanUrl from "./files/groundsman.glb?url";
import floorUrl from "./files/floor.jpg";
import pressFloorUrl from "./files/press-floor.jpg";
import pressPropsUrl from "./files/press-props.jpg";
import pressWallsUrl from "./files/press-walls.jpg";
import pressUrl from "./files/press.glb?url";
import propsUrl from "./files/props.jpg";
import raeUrl from "./files/rae.glb?url";
import recordsFloorUrl from "./files/records-floor.jpg";
import recordsPropsUrl from "./files/records-props.jpg";
import recordsWallsUrl from "./files/records-walls.jpg";
import recordsUrl from "./files/records.glb?url";
import roomUrl from "./files/room.glb?url";
import suiteFloorUrl from "./files/suite-floor.jpg";
import suitePropsUrl from "./files/suite-props.jpg";
import suiteWallsUrl from "./files/suite-walls.jpg";
import suiteUrl from "./files/suite.glb?url";
import tunnelFloorUrl from "./files/tunnel-floor.jpg";
import tunnelPropsUrl from "./files/tunnel-props.jpg";
import tunnelWallsUrl from "./files/tunnel-walls.jpg";
import tunnelUrl from "./files/tunnel.glb?url";
import wallsUrl from "./files/walls.jpg";
import { type SuspectId } from "./interview";
import { FLOORS, PLACES, RETURNS, STARTS, WAITING } from "./places";
import { AREAS, type AreaId, type Face, type PlaceId } from "./plot";
import { BHANDARI, DAS, loadLooks, MEHRA, Person, RAE, SETHI, STRIDE, WALIA, type Looks, type Mood } from "./person";
import { findPath, slide, type Spot } from "./walk";

export interface BoardRow {
  season: string;
  team: string | null;
  fresh?: boolean;
}

export interface MarkerSpot {
  x: number;
  y: number;
  /** Which edge of the screen it is waiting at, or "" when the place itself is in view. */
  side: "left" | "right" | "";
}

export type Ground = "boards" | "rug" | "concrete" | "mat" | "tile";

interface Events {
  /** Rae has walked up to a place. */
  arrive(id: PlaceId): void;
  /** Rae has started to walk away. */
  leave(): void;
  /** A foot has come down. */
  step(on: Ground): void;
  /** Who is speaking right now, and how loudly. */
  voice(): { who: string; level: number } | null;
  /** The browser has taken the 3D picture away, or given it back. */
  lost(gone: boolean): void;
  /** Where each marker goes on the screen now, in CSS pixels. Places out of sight wait at the edge. */
  markers(at: Map<PlaceId, MarkerSpot>): void;
}

/** The most dots on the way to the next place. */
const TRAIL = 60;
const SPEED = 1.75;
const FONT = "Rokkitt";
/** How far markers stay from the sides of the screen, so that their names fit. */
const EDGE = 66;

function wordsTexture(width: number, height: number, draw: (ink: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ink = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const redraw = (how = draw) => {
    ink.clearRect(0, 0, width, height);
    how(ink);
    texture.needsUpdate = true;
  };
  redraw();
  return { texture, redraw };
}

function drawBoard(ink: CanvasRenderingContext2D, rows: BoardRow[]) {
  const size = ink.canvas.width;
  const wood = ink.createRadialGradient(size / 2, size * 0.12, 60, size / 2, size * 0.4, size * 0.95);
  wood.addColorStop(0, "#5b3220");
  wood.addColorStop(1, "#27120a");
  ink.fillStyle = wood;
  ink.fillRect(0, 0, size, size);
  ink.textBaseline = "middle";
  ink.textAlign = "center";
  ink.fillStyle = "#f3d48a";
  ink.font = `800 92px ${FONT}, serif`;
  ink.fillText("IPL winners", size / 2, 84);
  const top = 158;
  const gap = (size - top - 34) / rows.length;
  rows.forEach((row, i) => {
    const y = top + gap * (i + 0.5);
    if (row.team === null || row.fresh) {
      ink.fillStyle = row.fresh ? "#e9bd5c" : "#120704";
      ink.fillRect(236, y - gap * 0.42, size - 286, gap * 0.84);
      ink.fillStyle = row.fresh ? "#7a5514" : "#b08a45";
      for (const x of [256, size - 70]) {
        ink.beginPath();
        ink.arc(x, y, 7, 0, 7);
        ink.fill();
      }
    }
    ink.font = `700 54px ${FONT}, serif`;
    ink.textAlign = "right";
    ink.fillStyle = "#f3d48a";
    ink.fillText(row.season, 200, y + 4);
    ink.textAlign = "left";
    if (row.team === null) return;
    ink.fillStyle = row.fresh ? "#2a1306" : "#fbe9bd";
    ink.fillText(row.team, 290, y + 4, size - 380);
  });
}

export class Room {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(40, 1, 0.1, 110);
  private rae!: Person;
  private suspects = new Map<SuspectId, Person>();
  private area: AreaId = "museum";
  private areas: Record<AreaId, THREE.Group> = { museum: new THREE.Group(), tunnel: new THREE.Group(), dressing: new THREE.Group(), press: new THREE.Group(), suite: new THREE.Group(), records: new THREE.Group() };
  /** The area that is being furnished. */
  private into = this.areas.museum;
  /** The film or another full screen is in front, so nothing needs drawing. */
  private resting = false;
  private ready: Partial<Record<AreaId, Promise<void>>> = { museum: Promise.resolve() };
  /** While this is on, Rae stays put. */
  /** How much longer Rae stays down at something on the floor, in seconds. */
  private down = 0;
  private held = false;
  /** How far Rae has walked, in metres. */
  private ground = 0;
  private board!: ReturnType<typeof wordsTexture>;
  private motes?: THREE.Points;
  private at: Spot = { x: STARTS.museum.x, z: STARTS.museum.z };
  private heading = 0;
  private path: Spot[] = [];
  private bound: PlaceId | null = null;
  private here: PlaceId | null = null;
  private keys = new Set<string>();
  private eye = new THREE.Vector3(0, 4.6, 9);
  private aim = new THREE.Vector3(0, 1, 0);
  private covered = { right: 0, bottom: 0 };
  private coverNow = { right: 0, bottom: 0 };
  private ring!: THREE.Mesh;
  /** Gold dots on the floor, from Rae to where the story goes next. */
  private trail!: THREE.InstancedMesh;
  private target: PlaceId | null = null;
  /** Where the trail was last laid from, and the dots along it. */
  private laid: { from: Spot; dots: Spot[] } | null = null;
  private last = 0;
  private watch: ResizeObserver;
  private stops: (() => void)[] = [];
  private gone = false;
  private slow = 0;
  private counted = 0;

  constructor(private canvas: HTMLCanvasElement, private events: Events, private calm: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.scene.background = new THREE.Color(0x0b1614);
    // The renderer picks up again by itself, but the reflections were only ever on the graphics card.
    const lost = () => !this.gone && this.events.lost(true);
    const back = () => {
      if (this.gone) return;
      this.reflect();
      this.events.lost(false);
    };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    this.stops.push(() => canvas.removeEventListener("webglcontextlost", lost), () => canvas.removeEventListener("webglcontextrestored", back));
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(canvas);
  }

  async load(rows: BoardRow[]) {
    const models = new GLTFLoader();
    const [room, rae, looks, curator, curatorLooks, pictures] = await Promise.all([
      counted(models.loadAsync(roomUrl), 4),
      counted(models.loadAsync(raeUrl), 4),
      loadLooks(RAE),
      counted(models.loadAsync(curatorUrl), 4),
      loadLooks(MEHRA),
      this.baked({ floor: floorUrl, walls: wallsUrl, props: propsUrl }),
      // The signs can fall back to another font, so a font that fails must not stop the game.
      ...[700, 800].map((weight) => document.fonts.load(`${weight} 40px ${FONT}`).catch(() => [])),
    ]);
    if (this.gone) return;
    this.scene.add(this.areas.museum);
    this.furnish(room, pictures);
    this.light();
    this.glass();
    this.night();
    this.tunnel();
    this.signs(rows);
    this.oldCups();
    this.dust();

    this.rae = new Person(rae, looks, this.calm);
    this.addSuspect("curator", curator, curatorLooks, "rest", "worried");
    this.scene.add(this.rae.group);
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.21, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }),
    );
    this.ring.position.y = 0.02;
    this.scene.add(this.ring);
    this.trail = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.05, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffc64a, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }),
      TRAIL,
    );
    this.trail.frustumCulled = false;
    this.trail.count = 0;
    this.scene.add(this.trail);
    this.listen();
    this.resize();
    this.moveCamera(1);
    this.place();
    this.rest(this.resting);
  }

  /** The pictures that hold a room's colours and light. */
  private async baked(urls: Record<string, string>) {
    const loader = new THREE.TextureLoader();
    return Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        const map = await counted(loader.loadAsync(url), 2);
        map.flipY = false;
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;
        return [name, map] as const;
      }),
    );
  }

  private furnish(room: GLTF, pictures: (readonly [string, THREE.Texture])[]) {
    for (const [name, map] of pictures) {
      const mesh = room.scene.getObjectByName(name) as THREE.Mesh;
      mesh.material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
      this.into.add(mesh);
    }
  }

  private addSuspect(who: SuspectId, model: GLTF, looks: Looks, mood: Mood, face: Face) {
    const person = new Person(model, looks, this.calm);
    const { x, z, heading, seated } = WAITING[who];
    person.group.position.set(x, 0, z);
    person.group.rotation.y = heading;
    person.mood = mood;
    person.setFace(face);
    this.suspects.set(who, person);
    // Someone who sits has their feet out in front.
    const reach = seated ? 0.55 : 0;
    this.into.add(person.group, this.shadowUnder({ x: x + Math.sin(heading) * reach, z: z + Math.cos(heading) * reach }));
  }

  /** Downloads a place and whoever is in it, once. A failed download is tried again next time. */
  prepare(area: AreaId): Promise<void> {
    return (this.ready[area] ??= (area === "tunnel" ? this.loadTunnel() : area === "dressing" ? this.loadDressing() : area === "press" ? this.loadPress() : area === "suite" ? this.loadSuite() : this.loadRecords()).catch((error) => {
      delete this.ready[area];
      throw error;
    }));
  }

  private async loadTunnel() {
    const models = new GLTFLoader();
    const [tunnel, groundsman, looks, pictures] = await Promise.all([
      counted(models.loadAsync(tunnelUrl), 4),
      counted(models.loadAsync(groundsmanUrl), 4),
      loadLooks(DAS),
      this.baked({ floor: tunnelFloorUrl, walls: tunnelWallsUrl, props: tunnelPropsUrl }),
    ]);
    await this.build("tunnel", () => {
      this.furnish(tunnel, pictures);
      this.outside(5, 0, 0, 1);
      this.tunnelSigns();
      this.addSuspect("groundsman", groundsman, looks, "proud", "stern");
    });
  }

  private async loadDressing() {
    const models = new GLTFLoader();
    const [dressing, captain, looks, pictures] = await Promise.all([
      counted(models.loadAsync(dressingUrl), 4),
      counted(models.loadAsync(captainUrl), 4),
      loadLooks(SETHI),
      this.baked({ floor: dressingFloorUrl, walls: dressingWallsUrl, props: dressingPropsUrl }),
    ]);
    await this.build("dressing", () => {
      this.furnish(dressing, pictures);
      this.dressingSigns();
      this.addSuspect("captain", captain, looks, "rest", "worried");
    });
  }

  private async loadPress() {
    const models = new GLTFLoader();
    const [press, commentator, looks, pictures] = await Promise.all([
      counted(models.loadAsync(pressUrl), 4),
      counted(models.loadAsync(commentatorUrl), 4),
      loadLooks(WALIA),
      this.baked({ floor: pressFloorUrl, walls: pressWallsUrl, props: pressPropsUrl }),
    ]);
    await this.build("press", () => {
      this.furnish(press, pictures);
      this.outside(-0.6, -6.8, -17.5, 1.6, Math.PI / 2);
      this.pressSigns();
      this.addSuspect("commentator", commentator, looks, "proud", "smirk");
    });
  }

  private async loadSuite() {
    const models = new GLTFLoader();
    const [suite, owner, looks, pictures] = await Promise.all([
      counted(models.loadAsync(suiteUrl), 4),
      counted(models.loadAsync(ownerUrl), 4),
      loadLooks(BHANDARI),
      this.baked({ floor: suiteFloorUrl, walls: suiteWallsUrl, props: suitePropsUrl }),
    ]);
    await this.build("suite", () => {
      this.furnish(suite, pictures);
      this.outside(-2.6, -6.8, -17.5, 1.6, Math.PI / 2);
      this.suiteSigns();
      this.vault();
      this.sliver();
      this.addSuspect("owner", owner, looks, "proud", "stern");
    });
  }

  private async loadRecords() {
    const models = new GLTFLoader();
    const [records, pictures] = await Promise.all([
      counted(models.loadAsync(recordsUrl), 4),
      this.baked({ floor: recordsFloorUrl, walls: recordsWallsUrl, props: recordsPropsUrl }),
    ]);
    await this.build("records", () => {
      this.furnish(records, pictures);
      this.recordsSigns();
      this.cabinet();
    });
  }

  private async build(area: AreaId, fill: () => void) {
    if (this.gone) return;
    const group = this.areas[area];
    this.into = group;
    this.scene.add(group);
    fill();
    // Send everything to the graphics chip now, so that walking in does not stutter.
    const compiled = this.renderer.compileAsync(group, this.camera, this.scene).catch(() => {});
    group.visible = this.area === area;
    await compiled;
  }

  /** Moves Rae to another place, which must be ready first. */
  enter(area: AreaId) {
    const from = this.area;
    this.depart();
    this.area = area;
    for (const id of Object.keys(this.areas) as AreaId[]) this.areas[id].visible = id === area;
    const { x, z, heading } = RETURNS[area]?.[from] ?? STARTS[area];
    this.at = { x, z };
    this.heading = heading;
    this.path = [];
    this.bound = null;
    this.keys.clear();
    const tunnel = area === "tunnel";
    if (from !== area) this.unload(from);
    this.lamp.color.set(tunnel ? 0xffdcae : 0xffe0b0);
    this.lamp.intensity = tunnel ? 1.9 : 2.3;
    // Away from the museum the cold light is not the moon, but the floodlights outside.
    this.moon.color.set(area === "museum" ? 0x7fa6ff : 0xcfe0ff);
    if (tunnel) this.moon.position.set(9, 3.4, 1.6);
    else if (area !== "museum") this.moon.position.set(0, 4.2, -5);
    else this.moon.position.set(-5, 3.1, -0.5);
    this.place();
    this.moveCamera(1);
  }

  private reflect() {
    const mirror = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = mirror.fromScene(new RoomEnvironment(), 0.04).texture;
    mirror.dispose();
  }

  /** Gives back the graphics memory of a place Rae has left. It is filled again on the way in. */
  private unload(area: AreaId) {
    this.areas[area].traverse((node) => {
      const { material } = node as THREE.Mesh;
      for (const one of material ? [material].flat() : []) for (const value of Object.values(one)) if (value instanceof THREE.Texture) value.dispose();
    });
  }

  private light() {
    this.reflect();
    this.scene.environmentIntensity = 0.22;
    this.scene.add(new THREE.HemisphereLight(0xbcd0e8, 0x6a3c22, 1.15));
    const lamp = new THREE.DirectionalLight(0xffe0b0, 2.3);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.radius = 5;
    lamp.shadow.bias = -0.0008;
    lamp.shadow.normalBias = 0.02;
    Object.assign(lamp.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -1.4, near: 0.5, far: 9 });
    this.lamp = lamp;
    this.scene.add(lamp, lamp.target);
    this.moon = new THREE.DirectionalLight(0x7fa6ff, 1.6);
    this.moon.position.set(-5, 3.1, -0.5);
    this.scene.add(this.moon);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 6.1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42 }));
    shade.position.set(0, 0.017, 0.25);
    shade.receiveShadow = true;
    this.scene.add(shade);
  }
  private lamp!: THREE.DirectionalLight;
  private moon!: THREE.DirectionalLight;

  private glass() {
    const glass = new THREE.MeshStandardMaterial({ color: 0xd6efff, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0.2, envMapIntensity: 3, depthWrite: false, side: THREE.DoubleSide });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.28, envMapIntensity: 5 });
    const box = (material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, turn = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.rotation.y = turn;
      this.into.add(mesh);
    };
    const [cx, cz, half, tall, y] = [0.3, -0.55, 0.31, 0.72, 1.365];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(brass, 0.02, tall, 0.02, cx + sx * half, y, cz + sz * half);
    for (const s of [-1, 1]) {
      box(brass, half * 2 + 0.02, 0.02, 0.02, cx, y + tall / 2, cz + s * half);
      box(brass, 0.02, 0.02, half * 2, cx + s * half, y + tall / 2, cz);
    }
    box(glass, half * 2, tall, 0.006, cx, y, cz - half);
    box(glass, 0.006, tall, half * 2, cx + half, y, cz);
    box(glass, 0.006, tall, half * 2, cx - half, y, cz);
    // The front pane is the door, left hanging open.
    const open = 1.15;
    box(glass, half * 2, tall, 0.006, cx - half + Math.cos(open) * half, y, cz + half + Math.sin(open) * half, -open);
    for (const at of [0, 2]) box(brass, 0.014, tall, 0.014, cx - half + Math.cos(open) * half * at, y, cz + half + Math.sin(open) * half * at);
    box(glass, 1.8, 0.34, 0.006, -2.55, 1.06, -2.12);
    box(glass, 1.8, 0.006, 0.48, -2.55, 1.23, -2.36);
    for (const s of [-1, 1]) for (const z of [-2.12, -2.6]) box(brass, 0.016, 0.34, 0.016, -2.55 + s * 0.9, 1.06, z);
  }

  private signs(rows: BoardRow[]) {
    const add = (texture: THREE.Texture, w: number, h: number, x: number, y: number, z: number, turn = 0) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
      mesh.position.set(x, y, z);
      mesh.rotation.y = turn;
      this.into.add(mesh);
    };
    this.board = wordsTexture(1024, 1024, (ink) => drawBoard(ink, rows));
    add(this.board.texture, 1.6, 1.6, 2.35, 2.1, -2.755);
    const sign = (text: string, w: number, h: number, size: number) =>
      wordsTexture(w, h, (ink) => {
        ink.fillStyle = "#2a1306";
        ink.font = `800 ${size}px ${FONT}, serif`;
        ink.textAlign = "center";
        ink.textBaseline = "middle";
        ink.fillText(text, w / 2, h / 2 + size * 0.06, w * 0.92);
      }).texture;
    add(sign("Players’ tunnel", 512, 132, 78), 1.06, 0.273, 5.115, 2.72, -0.55, -Math.PI / 2);
    add(sign("The Cup", 256, 96, 74), 0.36, 0.135, 0.3, 0.7, -0.2255);
  }

  /** The empty stands around the pitch, under the floodlights. The ground is a small model, made larger for a longer view. */
  private outside(x: number, y: number, z: number, size: number, turn = 0) {
    const ground = new THREE.Group();
    ground.position.set(x, y, z);
    ground.rotation.y = turn;
    ground.scale.setScalar(size);
    this.into.add(ground);
    // Part of a bowl around the pitch: straight up for a wall, or leaning back for a stand.
    const ring = (low: number, high: number, from: number, to: number, texture: THREE.Texture) => {
      texture.wrapS = THREE.RepeatWrapping;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(high, low, to - from, 64, 1, true, -0.35, Math.PI + 0.7),
        new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.BackSide }),
      );
      mesh.position.y = (from + to) / 2;
      ground.add(mesh);
    };
    const field = wordsTexture(1024, 1024, (ink) => {
      for (let i = 0; i < 16; i++) {
        ink.fillStyle = i % 2 ? "#4b7a48" : "#43703f";
        ink.fillRect(i * 64, 0, 64, 1024);
      }
      ink.strokeStyle = "#e6e2d2";
      ink.lineWidth = 7;
      ink.beginPath();
      ink.arc(512, 512, 478, 0, 7);
      ink.stroke();
      ink.lineWidth = 3;
      ink.setLineDash([10, 12]);
      ink.beginPath();
      ink.ellipse(512, 512, 250, 200, 0, 0, 7);
      ink.stroke();
      ink.setLineDash([]);
      ink.fillStyle = "#b99f6c";
      ink.fillRect(436, 490, 152, 44);
      ink.fillStyle = "#f3efe0";
      for (const x of [452, 568]) ink.fillRect(x, 494, 3, 36);
    });
    const grass = new THREE.Mesh(new THREE.CircleGeometry(10.2, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: field.texture, toneMapped: false }));
    grass.position.y = -0.06;
    ground.add(grass);
    ring(10.1, 10.1, -0.07, 0.85, wordsTexture(16, 64, (ink) => {
      ink.fillStyle = "#d9d5c6";
      ink.fillRect(0, 0, 16, 64);
      ink.fillStyle = "#1d5a52";
      ink.fillRect(0, 0, 16, 9);
      ink.fillStyle = "rgb(0 0 0 / 0.25)";
      ink.fillRect(0, 56, 16, 8);
    }).texture);
    ring(10.1, 16, 0.85, 3.5, wordsTexture(2048, 512, (ink) => {
      // Concrete steps, with a row of empty seats on each and stairs between the blocks.
      const rows = 16;
      const tall = 512 / rows;
      for (let row = 0; row < rows; row++) {
        const top = row * tall;
        const light = 0.5 + (0.5 * row) / rows;
        ink.fillStyle = `rgb(${66 * light} ${74 * light} ${86 * light})`;
        ink.fillRect(0, top, 2048, tall);
        for (let seat = 0; seat < 256; seat++) {
          const vary = light * (0.86 + ((seat * 37 + row * 91) % 17) / 60);
          ink.fillStyle = `rgb(${38 * vary} ${98 * vary} ${112 * vary})`;
          ink.beginPath();
          ink.roundRect(seat * 8 + 1, top + 5, 6.4, tall - 14, 2);
          ink.fill();
        }
        for (let stair = 0; stair < 8; stair++) {
          ink.fillStyle = `rgb(${128 * light} ${130 * light} ${132 * light})`;
          ink.fillRect(stair * 256 + 118, top, 20, tall);
          ink.fillStyle = "rgb(0 0 0 / 0.35)";
          ink.fillRect(stair * 256 + 118, top + tall * 0.55, 20, tall * 0.45);
        }
      }
    }).texture);
    ring(17, 17, 3, 11, wordsTexture(2048, 512, (ink) => {
      const sky = ink.createLinearGradient(0, 0, 0, 512);
      sky.addColorStop(0, "#050914");
      sky.addColorStop(1, "#152540");
      ink.fillStyle = sky;
      ink.fillRect(0, 0, 2048, 512);
      for (const x of [560, 1010, 1430]) {
        ink.fillStyle = "#0a111c";
        ink.fillRect(x - 4, 440, 8, 72);
        ink.fillRect(x - 46, 390, 92, 54);
        const glow = ink.createRadialGradient(x, 416, 4, x, 416, 200);
        glow.addColorStop(0, "rgb(232 242 255 / 0.9)");
        glow.addColorStop(0.2, "rgb(190 214 255 / 0.36)");
        glow.addColorStop(1, "rgb(190 214 255 / 0)");
        ink.fillStyle = glow;
        ink.fillRect(x - 200, 216, 400, 296);
        ink.fillStyle = "#fbfdff";
        for (let i = 0; i < 15; i++) ink.fillRect(x - 41 + (i % 5) * 17, 395 + Math.floor(i / 5) * 16, 12, 10);
      }
    }).texture);
  }

  /** Words on a wall, w by h metres. */
  private sign(w: number, h: number, x: number, y: number, z: number, draw: (ink: CanvasRenderingContext2D, w: number, h: number) => void): THREE.Mesh {
    const [across, down] = [Math.round(w * 520), Math.round(h * 520)];
    const { texture } = wordsTexture(across, down, (ink) => {
      ink.textAlign = "center";
      ink.textBaseline = "middle";
      draw(ink, across, down);
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
    mesh.position.set(x, y, z);
    this.into.add(mesh);
    return mesh;
  }

  /** The screens and papers on the commentator's desk, and the name on the owner's door. */
  private pressSigns() {
    this.sign(1.14, 0.17, -0.575, 2.7, -1.935, (ink, w, h) => {
      ink.fillStyle = "#ff6a4d";
      ink.shadowColor = "#ff3a22";
      ink.shadowBlur = 26;
      ink.font = `800 78px ${FONT}, serif`;
      ink.fillText("Off air", w / 2, h / 2 + 5);
    });
    this.sign(0.84, 0.17, 4.07, 2.42, -1.945, (ink, w, h) => {
      ink.fillStyle = "#2a1306";
      ink.font = `800 62px ${FONT}, serif`;
      ink.fillText("Owner’s suite", w / 2, h / 2 + 4, w * 0.94);
    });
    const screen = (x: number, turn: number, draw: (ink: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const front = 1.66 - 0.0175 * Math.cos(turn);
      this.sign(0.636, 0.376, x + 0.0175 * Math.sin(turn), 1.11, -front, draw).rotation.y = turn;
    };
    screen(-2.45, 0.1, (ink, w, h) => {
      // The museum's camera, which was switched off.
      ink.fillStyle = "#0d1a1c";
      ink.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        ink.fillStyle = `rgb(190 215 215 / ${0.05 + ((i * 53) % 11) / 90})`;
        ink.fillRect((i * 137) % w, (i * 89) % h, 9, 2);
      }
      ink.fillStyle = "#dff3f0";
      ink.font = `700 26px ${FONT}, serif`;
      ink.fillText("Museum camera", w / 2, h * 0.3);
      ink.font = `800 44px ${FONT}, serif`;
      ink.fillText("Switched off", w / 2, h * 0.52);
      ink.font = `700 26px ${FONT}, serif`;
      ink.fillText("11:30 pm", w / 2, h * 0.74);
    });
    screen(-1.7, -0.02, (ink, w, h) => {
      ink.fillStyle = "#12324d";
      ink.fillRect(0, 0, w, h);
      ink.fillStyle = "#e9bd5c";
      ink.fillRect(0, h * 0.68, w, h * 0.32);
      ink.fillStyle = "#fff3d4";
      ink.font = `800 64px ${FONT}, serif`;
      ink.fillText("The final", w / 2, h * 0.36);
      ink.fillStyle = "#2a1306";
      ink.font = `700 34px ${FONT}, serif`;
      ink.fillText("Live tomorrow, 7 pm", w / 2, h * 0.85);
    });
    screen(1.35, -0.1, (ink, w, h) => {
      // Runs in each over.
      ink.fillStyle = "#0f2420";
      ink.fillRect(0, 0, w, h);
      ink.fillStyle = "#dff3e8";
      ink.font = `700 26px ${FONT}, serif`;
      ink.fillText("Runs in each over", w / 2, 24);
      [6, 9, 4, 12, 15, 7, 5, 8, 11, 3, 9, 14, 6, 10, 13, 17, 8, 12, 19, 16].forEach((runs, i) => {
        ink.fillStyle = runs > 13 ? "#e9bd5c" : "#4fa58f";
        ink.fillRect(20 + i * ((w - 40) / 20), h - 12 - runs * 7, (w - 40) / 20 - 4, runs * 7);
      });
    });
    /** A page lying on the desk. */
    const page = (w: number, h: number, x: number, y: number, z: number, turn: number, draw: (ink: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const mesh = this.sign(w, h, x, y, z, draw);
      mesh.rotation.set(-Math.PI / 2, 0, turn);
    };
    page(0.26, 0.365, 0.7, 0.7932, -1.5, 0.06, (ink, w, h) => {
      ink.fillStyle = "#f4efe0";
      ink.fillRect(0, 0, w, h);
      ink.fillStyle = "#a32a1e";
      ink.font = `800 21px ${FONT}, serif`;
      ["“The cup has", "been stolen!”"].forEach((line, i) => ink.fillText(line, w / 2, 26 + i * 22));
      ink.fillStyle = "#3a4550";
      for (let i = 0; i < 5; i++) ink.fillRect(14, 74 + i * 13, w - 28 - (i % 3 === 2 ? 40 : 0), 3);
      ink.font = `700 16px ${FONT}, serif`;
      ink.fillText("Printed 10:40 pm", w / 2, h - 22);
    });
    page(0.2, 0.22, -2.98, 0.8085, -1.485, 0.12, (ink, w) => {
      ink.fillStyle = "#f4efe0";
      ink.fillRect(0, 0, w, 200);
      ink.fillStyle = "#a89d84";
      ink.font = "italic 700 15px Karla, sans-serif";
      ["Move the cup", "tonight, or", "everyone hears", "about your", "ankle"].forEach((line, i) => ink.fillText(line, w / 2, 18 + i * 20));
    });
  }

  /** The bills on the owner's desk, and the page of the brochure that was folded down. */
  private suiteSigns() {
    const page = (w: number, h: number, x: number, y: number, z: number, turn: number, draw: (ink: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const mesh = this.sign(w, h, x, y, z, draw);
      mesh.rotation.set(-Math.PI / 2, 0, turn);
    };
    const bills = [[-2.8, 0.99, 0.5, 0], [-2.48, 1.03, -0.35, 0.0045], [-2.3, 0.91, 0.22, 0.009], [-2.62, 0.87, -0.08, 0.0135]] as const;
    bills.forEach(([x, y, turn, up], i) =>
      page(0.2, 0.286, x, 0.7885 + up, -y, turn, (ink, w, h) => {
        ink.fillStyle = "#f4efe0";
        ink.fillRect(0, 0, w, h);
        ink.fillStyle = "#3a4550";
        ink.font = `800 17px ${FONT}, serif`;
        ink.fillText(["The bank", "Stadium rent", "Players’ pay", "The bank"][i]!, w / 2, 16);
        for (let k = 0; k < 6; k++) ink.fillRect(10, 34 + k * 11, w - 20 - (k % 3) * 14, 2);
        ink.save();
        ink.translate(w / 2, h * 0.76);
        ink.rotate(-0.16);
        ink.strokeStyle = ink.fillStyle = "#b3281c";
        ink.lineWidth = 3;
        ink.strokeRect(-46, -17, 92, 34);
        ink.font = `800 24px ${FONT}, serif`;
        ink.fillText("Unpaid", 0, 2);
        ink.restore();
      }),
    );
    // Turned to face the room, like a magazine left open beside the sofa.
    page(0.5, 0.345, 3.08, 0.4415, 0.57, 0.1, (ink, w, h) => {
      ink.fillStyle = "#f7f1e0";
      ink.fillRect(0, 0, w, h);
      ink.fillStyle = "#d9cdb0";
      ink.fillRect(w / 2 - 2, 0, 4, h);
      ink.fillStyle = "#12324d";
      ink.fillRect(12, 12, w / 2 - 26, h - 24);
      ink.fillStyle = "#e9bd5c";
      const x = w / 4 - 1;
      ink.beginPath();
      ink.moveTo(x - 30, 42);
      ink.quadraticCurveTo(x - 27, 96, x - 5, 102);
      ink.lineTo(x - 5, 120);
      ink.lineTo(x - 22, 132);
      ink.lineTo(x + 22, 132);
      ink.lineTo(x + 5, 120);
      ink.lineTo(x + 5, 102);
      ink.quadraticCurveTo(x + 27, 96, x + 30, 42);
      ink.fill();
      ink.strokeStyle = "#e9bd5c";
      ink.lineWidth = 5;
      for (const side of [-1, 1]) {
        ink.beginPath();
        ink.ellipse(x + side * 32, 66, 11, 17, 0, 0, 7);
        ink.stroke();
      }
      ink.fillStyle = "#2a1306";
      ink.font = `800 21px ${FONT}, serif`;
      ink.fillText("Gold cricket", w * 0.75, 30);
      ink.fillText("cup", w * 0.75, 52);
      ink.fillStyle = "#6b5b45";
      for (let k = 0; k < 4; k++) ink.fillRect(w / 2 + 16, 72 + k * 11, w / 2 - 32 - (k % 2) * 22, 2);
      ink.fillStyle = "#b3281c";
      ink.font = `800 30px ${FONT}, serif`;
      ink.fillText("Sold", w * 0.75, 142);
    });
  }

  private safe?: { door: THREE.Group; wheel: THREE.Group; lamps: THREE.MeshBasicMaterial[] };
  private lampsLit = 0;
  private safeOpen = 0;
  private wantSafeOpen = 0;

  /** The door of the owner's safe, with five lamps, and the stolen cup behind it. */
  private vault() {
    const room = this.scene.environment;
    const metal = (color: number, roughness: number, shine = 1) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.85, envMap: room, envMapIntensity: shine });
    const [steel, edge, brass] = [metal(0x56626d, 0.42), metal(0x7c8993, 0.3), metal(0xd9a441, 0.28, 1.2)];
    const [side, x, y, z] = [0.68, 0.62, 1.42, -1.99];
    const door = new THREE.Group();
    door.position.set(x - side / 2, y, z);
    const add = (shape: THREE.BufferGeometry, material: THREE.Material, px: number, py: number, pz: number, to: THREE.Object3D = door) => {
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.set(px, py, pz);
      to.add(mesh);
      return mesh;
    };
    const mid = side / 2;
    add(new THREE.BoxGeometry(side, side, 0.07), steel, mid, 0, 0.035);
    for (const [w, h, px, py] of [[side, 0.03, 0, mid - 0.035], [side, 0.03, 0, 0.035 - mid], [0.03, side, mid - 0.035, 0], [0.03, side, 0.035 - mid, 0]] as const) add(new THREE.BoxGeometry(w - (w > h ? 0.04 : 0), h - (h > w ? 0.04 : 0), 0.014), edge, mid + px, py, 0.077);
    for (const py of [-0.2, 0.2]) add(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 18), edge, 0, py, 0.075);
    // The wheel in the middle.
    const wheel = new THREE.Group();
    wheel.position.set(mid, -0.07, 0.07);
    door.add(wheel);
    add(new THREE.CylinderGeometry(0.045, 0.055, 0.07, 28).rotateX(Math.PI / 2), brass, 0, 0, 0.035, wheel);
    add(new THREE.TorusGeometry(0.125, 0.012, 12, 48), brass, 0, 0, 0.065, wheel);
    for (let i = 0; i < 5; i++) {
      const spoke = add(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 10).translate(0, 0.065, 0), brass, 0, 0, 0.062, wheel);
      spoke.rotation.z = (i * 2 * Math.PI) / 5;
    }
    const lamps = Array.from({ length: 5 }, (_, i) => {
      const px = mid + (i - 2) * 0.105;
      add(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 28).rotateX(Math.PI / 2), brass, px, 0.2, 0.078);
      const glass = new THREE.MeshBasicMaterial({ color: 0x3a1512, toneMapped: false });
      add(new THREE.SphereGeometry(0.025, 20, 12).scale(1, 1, 0.6), glass, px, 0.2, 0.088);
      return glass;
    });
    this.into.add(door);
    this.safe = { door, wheel, lamps };

    // The cup, which only looks like gold.
    const cup = this.cup();
    cup.position.set(x, y - side / 2 + 0.012, z - 0.2);
    this.into.add(cup);
    const glow = new THREE.PointLight(0xffdfa6, 0.35, 0.9);
    glow.position.set(x, y + 0.25, z - 0.06);
    this.into.add(glow);
    this.lightLamps();
    this.turnSafe(Infinity);
  }

  /** The famous cup on its dark base. The inside can be drawn a little narrower, to cover a cup that is already there. */
  private cup(inside = 1, cut: THREE.Plane[] = []): THREE.Group {
    const metal = (color: number, roughness: number, shine: number) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.85, envMap: this.scene.environment, envMapIntensity: shine, clippingPlanes: cut });
    // Real gold is deeper than the copy.
    const [gold, brass] = [inside < 1 ? metal(0xe09a22, 0.3, 1.05) : metal(0xe2ab3c, 0.24, 1.5), metal(0xd9a441, 0.28, 1.2)];
    gold.side = THREE.DoubleSide;
    const cup = new THREE.Group();
    const add = (shape: THREE.BufferGeometry, material: THREE.Material, y = 0) => {
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.y = y;
      cup.add(mesh);
    };
    const outline = [[0, 0.12], [0.085, 0.12], [0.088, 0.135], [0.04, 0.155], [0.02, 0.185], [0.03, 0.2], [0.018, 0.215], [0.022, 0.245], [0.06, 0.275], [0.095, 0.335], [0.11, 0.42], [0.122, 0.47], [0.127, 0.475], [0.118 * inside, 0.47], [0.104 * inside, 0.42], [0, 0.29 + (1 - inside) * 0.2]];
    add(new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), 56), gold);
    for (const way of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([[0.112, 0.44], [0.17, 0.455], [0.19, 0.39], [0.15, 0.33], [0.088, 0.315]].map(([r, h]) => new THREE.Vector3(way * r!, h, 0)));
      add(new THREE.TubeGeometry(curve, 32, inside < 1 ? 0.0125 : 0.009, 10), gold);
    }
    add(new THREE.CylinderGeometry(0.115, 0.13, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0x24130b, roughness: 0.35, clippingPlanes: cut }), 0.06);
    for (const h of [0.03, 0.06, 0.09]) add(new THREE.CylinderGeometry(0.1245 - h * 0.06, 0.1285 - h * 0.06, 0.018, 48, 1, true, -0.9, 1.8), brass, h);
    return cup;
  }

  private shelfCards: ReturnType<typeof wordsTexture>[] = [];
  /** The gold that shows as the black paint comes off, from the rim down. */
  private shine?: { cup: THREE.Group; edge: THREE.Plane; light: THREE.PointLight };
  private shone = 0;
  private wantShine = 0;

  /** The cards by the five old cups, and the gold that is hidden on the fourth one. */
  private oldCups() {
    this.shelfCards = Array.from({ length: 5 }, (_, i) => {
      const card = wordsTexture(480, 136, () => {});
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.308, 0.086), new THREE.MeshBasicMaterial({ map: card.texture, toneMapped: false }));
      face.position.set(1.61 + i * 0.37, 0.8112, -2.4);
      face.rotation.x = -0.18;
      this.into.add(face);
      return card;
    });
    this.renderer.localClippingEnabled = true;
    const edge = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const cup = this.cup(0.94, [edge]);
    cup.scale.setScalar(0.86 * 1.015);
    cup.position.set(2.72, 0.764, -2.58);
    const light = new THREE.PointLight(0xffdfa6, 0, 1.3);
    light.position.set(2.72, 1.3, -2.2);
    this.into.add(cup, light);
    this.shine = { cup, edge, light };
    this.setShelf([], false);
    this.shineCup(Infinity);
  }

  /** Writes the names on the cards by the old cups, and shows the gold once the real one has been found. */
  setShelf(names: string[], found: boolean) {
    this.wantShine = found ? 1 : 0;
    this.shelfCards.forEach((card, i) =>
      card.redraw((ink) => {
        ink.fillStyle = names[i] ? "#fff1cd" : "#a89a7c";
        ink.fillRect(0, 0, 480, 136);
        ink.fillStyle = names[i] ? "#2a1306" : "#8a7c60";
        ink.textAlign = "center";
        ink.textBaseline = "middle";
        ink.font = `800 58px ${FONT}, serif`;
        const words = names[i]?.split(" ") ?? [];
        // Too faded to read from here.
        if (words.length === 0) for (const [y, w] of [[48, 300], [84, 210]] as const) ink.fillRect(240 - w / 2, y, w, 9);
        else if (names[i]!.length < 13) ink.fillText(names[i]!, 240, 73, 450);
        else words.length > 1 && [words.slice(0, -1).join(" "), words.at(-1)!].forEach((line, k) => ink.fillText(line, 240, 40 + k * 60, 450));
      }),
    );
  }

  private shineCup(dt: number) {
    if (!this.shine || (this.shone === this.wantShine && dt !== Infinity)) return;
    const step = this.calm || dt === Infinity ? 1 : dt / 1.7;
    // Starting again puts the paint back at once.
    this.shone = this.wantShine < this.shone ? this.wantShine : Math.min(this.wantShine, this.shone + step);
    this.shine.cup.visible = this.shone > 0;
    this.shine.edge.constant = -(1.19 - 0.45 * this.shone);
    this.shine.light.intensity = this.shone * 0.55;
  }

  private lightLamps() {
    this.safe?.lamps.forEach((glass, i) => glass.color.set(i < this.lampsLit ? 0x8dffa8 : 0x5a1a14));
  }

  /** Lights a lamp on the safe for every name, and opens or shuts its door. */
  setSafe(lit: number, open: boolean) {
    this.lampsLit = lit;
    this.wantSafeOpen = open ? 1 : 0;
    this.lightLamps();
  }

  private turnSafe(dt: number) {
    if (!this.safe) return;
    if (this.safeOpen !== this.wantSafeOpen) {
      const step = this.calm ? 1 : dt * 0.5;
      this.safeOpen = THREE.MathUtils.clamp(this.wantSafeOpen, this.safeOpen - step, this.safeOpen + step);
    }
    // The wheel turns first, then the door comes round.
    const [turn, swing] = [Math.min(1, this.safeOpen / 0.35), Math.max(0, (this.safeOpen - 0.3) / 0.7)];
    this.safe.wheel.rotation.z = -turn * 4.2 - this.lampsLit * 0.25;
    this.safe.door.rotation.y = -1.95 * swing * swing * (3 - 2 * swing);
  }

  private glow?: THREE.Mesh;
  private wantGlow = false;

  /** Light from the records room, along the side of the bookcase that hides it. */
  private sliver() {
    const { texture } = wordsTexture(128, 256, (ink) => {
      const across = ink.createLinearGradient(0, 0, 128, 0);
      for (const [at, alpha] of [[0, 0], [0.42, 0.22], [0.49, 0.95], [0.53, 0.95], [0.6, 0.22], [1, 0]] as const) across.addColorStop(at, `rgb(255 214 140 / ${alpha})`);
      ink.fillStyle = across;
      ink.fillRect(0, 0, 128, 256);
      // Softer at the top and the bottom.
      ink.globalCompositeOperation = "destination-in";
      const down = ink.createLinearGradient(0, 0, 0, 256);
      for (const [at, alpha] of [[0, 0], [0.06, 1], [0.94, 1], [1, 0]] as const) down.addColorStop(at, `rgb(0 0 0 / ${alpha})`);
      ink.fillStyle = down;
      ink.fillRect(0, 0, 128, 256);
      ink.globalCompositeOperation = "source-over";
    });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.2), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.glow.position.set(2.5, 1.12, -1.88);
    this.glow.visible = this.wantGlow;
    this.into.add(this.glow);
  }

  /** Shows or hides the light behind the owner's bookcase. */
  setGlow(on: boolean) {
    this.wantGlow = on;
    if (this.glow) this.glow.visible = on;
  }

  /** The sales book, the plan of the stadium, and the card on the cabinet. */
  private recordsSigns() {
    const tilt = 0.42;
    const page = (side: number, draw: (ink: CanvasRenderingContext2D, w: number, h: number) => void) => {
      const up = 0.058;
      const mesh = this.sign(0.235, 0.33, -2.05 + side * 0.128, 1.03 + Math.cos(tilt) * up, -0.42 + Math.sin(tilt) * up, draw);
      mesh.rotation.set(tilt - Math.PI / 2, side * 0.05, 0);
    };
    const rows = (ink: CanvasRenderingContext2D, w: number, lines: string[], from: number) =>
      lines.forEach((line, i) => {
        ink.fillText(line, w / 2, from + i * 24, w * 0.92);
        ink.fillRect(8, from + 12 + i * 24, w - 16, 1);
      });
    page(-1, (ink, w) => {
      ink.fillStyle = "#3a2a1c";
      ink.font = `800 20px ${FONT}, serif`;
      ink.fillText("Sold", w / 2, 16);
      ink.font = `700 15px ${FONT}, serif`;
      rows(ink, w, ["Two old bats", "A signed ball", "One gold cup", ""], 46);
    });
    page(1, (ink, w) => {
      ink.fillStyle = "#3a2a1c";
      ink.font = `800 20px ${FONT}, serif`;
      ink.fillText("Collected", w / 2, 16);
      ink.font = `700 15px ${FONT}, serif`;
      rows(ink, w, ["Yes", "Yes", "", ""], 46);
      ink.strokeStyle = ink.fillStyle = "#b3281c";
      ink.lineWidth = 2;
      ink.strokeRect(14, 82, w - 28, 22);
      ink.font = `800 16px ${FONT}, serif`;
      ink.fillText("Not yet", w / 2, 94);
    });
    this.sign(1.22, 0.74, 3.42, 1.98, -1.948, (ink, w, h) => {
      // The stadium from above.
      const [x, y] = [w * 0.5, h * 0.54];
      const oval = (rx: number, ry: number, fill: string | null, line: string, width: number) => {
        ink.beginPath();
        ink.ellipse(x, y, w * rx, h * ry, 0, 0, 7);
        if (fill) {
          ink.fillStyle = fill;
          ink.fill();
        }
        ink.strokeStyle = line;
        ink.lineWidth = width;
        ink.stroke();
      };
      oval(0.4, 0.41, "#d8cba8", "#6b4a2c", 4);
      ink.strokeStyle = "#a08a63";
      ink.lineWidth = 2;
      for (let i = 0; i < 28; i++) {
        const turn = (i / 28) * Math.PI * 2;
        ink.beginPath();
        ink.moveTo(x + Math.cos(turn) * w * 0.27, y + Math.sin(turn) * h * 0.28);
        ink.lineTo(x + Math.cos(turn) * w * 0.4, y + Math.sin(turn) * h * 0.41);
        ink.stroke();
      }
      oval(0.27, 0.28, "#7f9f68", "#6b4a2c", 3);
      ink.fillStyle = "#d9c690";
      ink.fillRect(x - 26, y - 7, 52, 14);
      ink.fillStyle = "#3a2a1c";
      ink.font = `800 30px ${FONT}, serif`;
      ink.fillText("The stadium", w / 2, 22);
      ink.font = `700 21px ${FONT}, serif`;
      for (const [name, px, py] of [["Museum", 0.09, 0.85], ["Press box", 0.9, 0.17], ["Tunnel", 0.5, 0.86]] as const) ink.fillText(name, w * px, h * py, w * 0.17);
    });
    // The two halves of the plaster mould lean open like a book, with the shape of the cup hollowed out of each.
    for (const side of [-1, 1]) {
      const hollow = this.sign(0.29, 0.4, 0, 0.217, 0.0525, (ink, w, h) => {
        const cup = new Path2D();
        cup.moveTo(w * 0.24, h * 0.13);
        cup.quadraticCurveTo(w * 0.27, h * 0.44, w * 0.45, h * 0.52);
        cup.lineTo(w * 0.45, h * 0.68);
        cup.quadraticCurveTo(w * 0.42, h * 0.77, w * 0.27, h * 0.79);
        cup.lineTo(w * 0.27, h * 0.87);
        cup.lineTo(w * 0.73, h * 0.87);
        cup.lineTo(w * 0.73, h * 0.79);
        cup.quadraticCurveTo(w * 0.58, h * 0.77, w * 0.55, h * 0.68);
        cup.lineTo(w * 0.55, h * 0.52);
        cup.quadraticCurveTo(w * 0.73, h * 0.44, w * 0.76, h * 0.13);
        cup.closePath();
        const shade = ink.createLinearGradient(w * 0.2, 0, w * 0.8, 0);
        for (const [at, colour] of [[0, "#6f6552"], [0.35, "#8f846e"], [0.75, "#b9ae97"], [1, "#cdc3ad"]] as const) shade.addColorStop(at, colour);
        // The handles, then the cup, each with a lit edge at the bottom right where the hollow ends.
        for (const [dx, dy, colour] of [[1.5, 1.5, "#f4eee0"], [0, 0, "#857a65"]] as const) {
          ink.strokeStyle = colour;
          ink.lineWidth = 8;
          for (const s of [-1, 1]) {
            ink.beginPath();
            ink.ellipse(w * (0.5 + s * 0.29) + dx, h * 0.28 + dy, w * 0.1, h * 0.095, 0, 0, 7);
            ink.stroke();
          }
          ink.save();
          ink.translate(dx, dy);
          ink.fillStyle = dx ? colour : shade;
          ink.fill(cup);
          ink.restore();
        }
      });
      const half = new THREE.Group();
      half.position.set(3.06 + side * 0.175, 0.9, -1.68);
      half.rotation.set(-0.2, -side * 0.3, 0, "YXZ");
      half.add(hollow);
      this.into.add(half);
    }
    this.sign(0.86, 0.15, 0.62, 2.35, -1.6, (ink, w, h) => {
      ink.fillStyle = "#f4efe0";
      ink.fillRect(0, 0, w, h);
      ink.fillStyle = "#2a1306";
      ink.font = `800 40px ${FONT}, serif`;
      ink.fillText("Every name opens a drawer", w / 2, h / 2 + 3, w * 0.94);
    });
  }

  private drawers: { box: THREE.Group; card: ReturnType<typeof wordsTexture>; out: number }[] = [];
  private drawerNames: string[] = [];
  private lastDrawer = false;

  /** The ten locked drawers in the cabinet, each with a card for a name. */
  private cabinet() {
    const room = this.scene.environment;
    const { texture: grain } = wordsTexture(512, 512, (ink) => {
      ink.fillStyle = "#7d5520";
      ink.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 420; i++) {
        ink.fillStyle = `rgb(${i % 3 ? "60 28 8" : "186 130 60"} / ${0.03 + ((i * 37) % 9) / 130})`;
        ink.fillRect(((i * 211) % 700) - 190, (i * 97) % 512, 180 + ((i * 53) % 300), 1 + (i % 3));
      }
    });
    const wood = new THREE.MeshStandardMaterial({ map: grain, color: 0xb4a873, roughness: 0.75, envMap: room, envMapIntensity: 0.06 });
    const inner = new THREE.MeshStandardMaterial({ color: 0x3a240c, roughness: 0.9, envMap: room, envMapIntensity: 0.2 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.85, roughness: 0.3, envMap: room, envMapIntensity: 1.2 });
    const [w, h, deep] = [0.43, 0.352, 0.27];
    this.drawers = Array.from({ length: 10 }, (_, i) => {
      const box = new THREE.Group();
      box.position.set(-0.72 + (i % 5) * 0.46, i < 5 ? 1.45 : 1.07, 0);
      const add = (material: THREE.Material, sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
        mesh.position.set(x, y, z);
        box.add(mesh);
      };
      add(wood, w, h, 0.02, 0, 0, 0.012);
      // A raised edge around the front.
      for (const s of [-1, 1]) {
        add(wood, w, 0.026, 0.01, 0, s * (h / 2 - 0.013), 0.026);
        add(wood, 0.026, h - 0.052, 0.01, s * (w / 2 - 0.013), 0, 0.026);
        add(inner, 0.012, h - 0.06, deep, s * (w / 2 - 0.02), -0.01, -deep / 2);
      }
      add(inner, w - 0.04, 0.012, deep, 0, -h / 2 + 0.035, -deep / 2);
      add(inner, w - 0.04, h - 0.06, 0.012, 0, -0.01, -deep);
      // The card holder, and a brass cup to pull with.
      for (const s of [-1, 1]) {
        add(brass, 0.336, 0.009, 0.01, 0, 0.055 + s * 0.052, 0.026);
        add(brass, 0.009, 0.113, 0.01, s * 0.1635, 0.055, 0.026);
      }
      const pull = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 0.6), brass);
      pull.position.set(0, -0.09, 0.022);
      box.add(pull);
      const card = wordsTexture(384, 116, () => {});
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.322, 0.097), new THREE.MeshBasicMaterial({ map: card.texture, toneMapped: false }));
      face.position.set(0, 0.055, 0.0235);
      box.add(face);
      this.into.add(box);
      return { box, card, out: 0 };
    });
    this.drawCards();
    this.slideDrawers(Infinity);
  }

  private drawCards() {
    this.drawers.forEach(({ card }, i) => {
      const name = this.drawerNames[i];
      card.redraw((ink) => {
        ink.fillStyle = name ? "#fff6dc" : "#a8987a";
        ink.fillRect(0, 0, 384, 116);
        if (!name) return;
        ink.fillStyle = "#2a1306";
        ink.textAlign = "center";
        ink.textBaseline = "middle";
        ink.font = `800 48px ${FONT}, serif`;
        const words = name.split(" ");
        const cut = name.length > 13 && words.length > 1 ? Math.ceil(words.length / 2) : 0;
        if (!cut) return ink.fillText(name, 192, 62, 360);
        ink.fillText(words.slice(0, cut).join(" "), 192, 34, 360);
        ink.fillText(words.slice(cut).join(" "), 192, 84, 360);
      });
    });
  }

  /** Opens a drawer for every name, and the last one of all once the slip has been found. */
  setDrawers(names: string[], last: boolean) {
    this.drawerNames = names;
    this.lastDrawer = last;
    this.drawCards();
  }

  private slideDrawers(dt: number) {
    this.drawers.forEach((drawer, i) => {
      const end = this.lastDrawer && i === 9;
      const want = end ? 0.25 : i < this.drawerNames.length ? 0.17 : 0;
      if (drawer.out !== want || dt === Infinity) {
        drawer.out = this.calm || dt === Infinity ? want : THREE.MathUtils.damp(drawer.out, want, 7, dt);
        if (Math.abs(drawer.out - want) < 0.001) drawer.out = want;
        drawer.box.position.z = -1.612 + drawer.out;
      }
    });
  }

  /** The players' name plates, and the plan for tomorrow on the whiteboard. */
  private dressingSigns() {
    ["Captain", "Opener", "Keeper", "All-rounder", "Spinner", "Fast bowler"].forEach((name, i) =>
      this.sign(0.48, 0.1, -1.6 + i * 0.8, 1.97, -1.515, (ink, w, h) => {
        ink.fillStyle = "#2a1306";
        ink.font = `800 42px ${FONT}, serif`;
        ink.fillText(name, w / 2, h / 2 + 3, w * 0.92);
      }),
    );
    this.sign(1.56, 0.82, 3.95, 1.66, -1.938, (ink, w, h) => {
      ink.fillStyle = "#1d3f7a";
      ink.textAlign = "left";
      ink.font = `800 84px ${FONT}, serif`;
      ink.fillText("The final", 34, 66);
      ink.font = `700 50px ${FONT}, serif`;
      ["Fitness test 9 am", "Team bus 3 pm", "Toss 7 pm"].forEach((line, i) => ink.fillText(line, 34, 158 + i * 76, w * 0.5));
      ink.fillStyle = "#a32a1e";
      ink.fillText("Sleep early!", 34, 388);
      // A fielding plan: the boundary, the inner ring, the pitch and the fielders.
      const [x, y] = [w * 0.77, h * 0.5];
      ink.strokeStyle = "#2c6b3c";
      ink.lineWidth = 6;
      ink.beginPath();
      ink.ellipse(x, y, w * 0.19, h * 0.43, 0, 0, 7);
      ink.stroke();
      ink.lineWidth = 3;
      ink.setLineDash([12, 10]);
      ink.beginPath();
      ink.ellipse(x, y, w * 0.095, h * 0.24, 0, 0, 7);
      ink.stroke();
      ink.setLineDash([]);
      ink.strokeRect(x - 11, y - 44, 22, 88);
      ink.fillStyle = "#a32a1e";
      for (const [dx, dy] of [[0.03, -0.3], [0.05, -0.28], [-0.09, -0.1], [-0.08, 0.12], [0.1, 0.02], [0.07, 0.2], [-0.14, 0.2], [0.15, -0.2], [0.02, 0.38]] as const) {
        ink.beginPath();
        ink.arc(x + dx * w, y + dy * h, 9, 0, 7);
        ink.fill();
      }
    });
  }

  private tunnelSigns() {
    this.sign(0.92, 0.19, -4.75, 2.3, -1.953, (ink, w, h) => {
      ink.fillStyle = "#2a1306";
      ink.font = `800 66px ${FONT}, serif`;
      ink.fillText("Dressing room", w / 2, h / 2 + 4, w * 0.92);
    });
    this.sign(1.4, 0.22, 2.35, 2.6, -1.9, (ink, w, h) => {
      ink.fillStyle = "#2a1306";
      ink.font = `800 78px ${FONT}, serif`;
      ink.fillText("Groundsman’s store", w / 2, h / 2 + 4, w * 0.94);
    });
    const poster = (title: string, lines: string[]) => (ink: CanvasRenderingContext2D, w: number, h: number) => {
      ink.fillStyle = "#1d5a52";
      ink.fillRect(w * 0.05, w * 0.05, w * 0.9, h * 0.27);
      ink.fillStyle = "#f3e6c4";
      ink.font = `800 ${Math.round(h * 0.15)}px ${FONT}, serif`;
      ink.fillText(title, w / 2, w * 0.05 + h * 0.145, w * 0.8);
      ink.fillStyle = "#2a1306";
      ink.font = `700 ${Math.round(h * 0.105)}px ${FONT}, serif`;
      lines.forEach((line, i) => ink.fillText(line, w / 2, h * (0.46 + i * 0.15), w * 0.86));
    };
    this.sign(0.48, 0.68, 4.72, 1.86, -1.965, poster("The final", ["Tomorrow", "Toss at 7 pm", "Gates open 4 pm", "Full house"]));
    this.sign(0.6, 0.44, -1.75, 1.86, -1.965, poster("Boots off!", ["No studs past", "the museum door"]));
  }

  /** What you can see through the window: a clear night and one of the ground's floodlights. */
  private night() {
    const { texture } = wordsTexture(512, 512, (ink) => {
      const sky = ink.createLinearGradient(0, 0, 0, 512);
      sky.addColorStop(0, "#14284f");
      sky.addColorStop(1, "#5f86bd");
      ink.fillStyle = sky;
      ink.fillRect(0, 0, 512, 512);
      ink.fillStyle = "#e8f0ff";
      for (let i = 0; i < 46; i++) ink.fillRect((i * 197) % 512, (i * 131) % 330, i % 5 ? 1.5 : 3, i % 5 ? 1.5 : 3);
      ink.fillStyle = "#0a1526";
      ink.fillRect(0, 440, 512, 72);
      ink.fillRect(196, 150, 9, 320);
      ink.fillRect(160, 110, 82, 48);
      ink.fillStyle = "#3a5480";
      for (let i = 0; i < 12; i++) ink.fillRect(166 + (i % 4) * 19, 115 + Math.floor(i / 4) * 14, 13, 9);
    });
    const view = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    view.position.set(-6.1, 2, 0.4);
    view.rotation.y = Math.PI / 2;
    this.into.add(view);
  }

  /** The way into the tunnel, hidden until the door is opened. The shut doors are part of the wall. */
  private tunnel() {
    const { texture } = wordsTexture(256, 512, (ink) => {
      ink.fillStyle = "#070b0c";
      ink.fillRect(0, 0, 256, 512);
      const glow = ink.createRadialGradient(128, 262, 6, 128, 262, 190);
      glow.addColorStop(0, "#d9e6ff");
      glow.addColorStop(0.16, "#7f9fce");
      glow.addColorStop(0.5, "#22344f");
      glow.addColorStop(1, "#22344f00");
      ink.fillStyle = glow;
      ink.fillRect(0, 0, 256, 512);
    });
    const way = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 2.36), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    way.position.set(5.085, 1.18, -0.55);
    way.rotation.y = -Math.PI / 2;
    this.doorway.add(way);
    const green = new THREE.MeshStandardMaterial({ color: 0x1d5a52, roughness: 0.6 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.3, envMapIntensity: 5 });
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(5.08, 1.18, -0.55 + side * 0.54);
      const add = (w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material) => {
        const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
        part.position.set(x, y, z);
        leaf.add(part);
      };
      add(0.04, 2.34, 0.53, 0, 0, -side * 0.265, green);
      for (const y of [-0.55, 0.45]) add(0.06, 0.78, 0.38, 0, y, -side * 0.265, green);
      add(0.1, 0.24, 0.03, 0, 0, -side * 0.48, brass);
      this.leaves.push({ leaf, side });
      this.doorway.add(leaf);
    }
    this.into.add(this.doorway);
    this.swing(this.open);
  }
  private doorway = new THREE.Group();
  private leaves: { leaf: THREE.Group; side: number }[] = [];
  private open = 0;
  private wantOpen = 0;

  private swing(open: number) {
    this.open = open;
    this.doorway.visible = open > 0;
    for (const { leaf, side } of this.leaves) leaf.rotation.y = side * open * 1.75;
  }

  /** Opens or shuts the tunnel door. */
  setDoor(open: boolean) {
    this.wantOpen = open ? 1 : 0;
  }

  /** Specks of dust in the moonlight. */
  private dust() {
    if (this.calm) return;
    const spots = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i++) {
      const t = Math.random();
      spots.set([-5 + t * 4.4, 0.2 + (1 - t) * 2 + Math.random() * 0.8, -0.6 + Math.random() * 2.2], i * 3);
    }
    const geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(spots, 3));
    const { texture } = wordsTexture(32, 32, (ink) => {
      const glow = ink.createRadialGradient(16, 16, 0, 16, 16, 16);
      glow.addColorStop(0, "#fff");
      glow.addColorStop(1, "#fff0");
      ink.fillStyle = glow;
      ink.fillRect(0, 0, 32, 32);
    });
    this.motes = new THREE.Points(geometry, new THREE.PointsMaterial({ map: texture, color: 0xbfd2ff, size: 0.02, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    this.into.add(this.motes);
  }

  /** A soft shadow for someone who stands still, because the lamp's own shadows only reach the things near Rae. */
  private shadowUnder({ x, z }: Spot) {
    const { texture } = wordsTexture(64, 64, (ink) => {
      const dark = ink.createRadialGradient(32, 32, 2, 32, 32, 31);
      dark.addColorStop(0, "rgb(0 0 0 / 0.6)");
      dark.addColorStop(1, "rgb(0 0 0 / 0)");
      ink.fillStyle = dark;
      ink.fillRect(0, 0, 64, 64);
    });
    const spot = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
    spot.position.set(x, 0.019, z);
    return spot;
  }

  private listen() {
    const on = <K extends keyof WindowEventMap>(name: K, run: (event: WindowEventMap[K]) => void) => {
      window.addEventListener(name, run);
      this.stops.push(() => window.removeEventListener(name, run));
    };
    const move: Record<string, string> = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
    on("keydown", (event) => {
      const way = move[event.code];
      const typing = (event.target as HTMLElement).closest?.("input, dialog");
      if (!way || typing || event.defaultPrevented || this.held || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      this.keys.add(way);
    });
    on("keyup", (event) => this.keys.delete(move[event.code] ?? ""));
    on("blur", () => this.keys.clear());
    const press = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || this.held) return;
      const box = this.canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), this.camera);
      const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0)), new THREE.Vector3());
      // A tap above the skirting board still means "over there", so keep it inside the walls.
      const { minX, maxX, minZ, maxZ } = FLOORS[this.area];
      if (hit) this.walkTo({ x: THREE.MathUtils.clamp(hit.x, minX, maxX), z: THREE.MathUtils.clamp(hit.z, minZ, maxZ) });
    };
    this.canvas.addEventListener("pointerdown", press);
  }

  private depart() {
    if (!this.here) return;
    this.here = null;
    this.down = 0;
    this.rae.mood = "rest";
    this.rae.glance = { side: 0, down: 0 };
    this.rae.setFace("smirk");
    this.events.leave();
  }

  walkTo(spot: Spot) {
    this.depart();
    this.bound = null;
    this.path = findPath(FLOORS[this.area], this.at, spot);
    const end = this.path.at(-1);
    if (end) {
      this.ring.position.set(end.x, 0.02, end.z);
      (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.9;
    }
  }

  visit(id: PlaceId) {
    if (this.here === id) return;
    this.depart();
    this.path = findPath(FLOORS[this.area], this.at, PLACES[id].stand);
    this.bound = id;
    if (this.path.length === 0) this.arrive();
  }

  /** Lays a trail to a place, or takes it away. */
  pointTo(id: PlaceId | null) {
    this.target = id;
    this.laid = null;
  }

  private layTrail(now: number) {
    if (!this.target || this.here) {
      this.trail.count = 0;
      return;
    }
    if (!this.laid || Math.hypot(this.at.x - this.laid.from.x, this.at.z - this.laid.from.z) > 0.25) {
      const dots: Spot[] = [];
      let from = this.at;
      let gap = 0.45;
      for (const to of findPath(FLOORS[this.area], this.at, PLACES[this.target].stand)) {
        const long = Math.hypot(to.x - from.x, to.z - from.z);
        for (; gap <= long; gap += 0.3) dots.push({ x: from.x + ((to.x - from.x) * gap) / long, z: from.z + ((to.z - from.z) * gap) / long });
        gap -= long;
        from = to;
      }
      this.laid = { from: { ...this.at }, dots: dots.slice(0, TRAIL) };
    }
    const { dots } = this.laid;
    const at = new THREE.Matrix4();
    dots.forEach(({ x, z }, i) => {
      // A slow wave runs along the dots, towards the place.
      const size = this.calm ? 1 : 0.8 + 0.5 * Math.max(0, Math.sin(now / 260 - i * 0.7));
      this.trail.setMatrixAt(i, at.makeScale(size, 1, size).setPosition(x, 0.018, z));
    });
    this.trail.count = dots.length;
    this.trail.instanceMatrix.needsUpdate = true;
  }

  /** Lets Rae go back to looking around the whole room. */
  stepBack() {
    this.depart();
  }

  react(mood: Mood, face: Face) {
    this.rae.mood = mood;
    this.rae.setFace(face);
    // A look at the floor does not take long, and then Rae stands up again.
    this.down = mood === "crouch" ? 2.2 : 0;
  }

  suspectReact(who: SuspectId, mood: Mood, face: Face) {
    const person = this.suspects.get(who);
    if (!person) return;
    person.mood = mood;
    person.setFace(face);
  }

  /** Stops drawing while something else covers the whole screen. */
  rest(on: boolean) {
    this.resting = on;
    // Before Rae has arrived there is nothing to draw yet: load() starts it.
    if (!this.gone && this.rae) this.renderer.setAnimationLoop(on ? null : (now) => this.frame(now));
  }

  /** Keeps Rae where they are, for a talk that a stray tap should not end. */
  hold(on: boolean) {
    this.held = on;
    if (on) this.keys.clear();
  }

  showBoard(rows: BoardRow[]) {
    this.board.redraw((ink) => drawBoard(ink, rows));
  }

  /** How many pixels at the right and the bottom of the screen a panel is hiding. */
  setCovered(right: number, bottom: number) {
    this.covered = { right, bottom };
  }

  private arrive() {
    const id = this.bound;
    if (!id) return;
    this.bound = null;
    this.here = id;
    this.events.arrive(id);
  }

  private frame(now: number) {
    const gap = now - this.last;
    const dt = Math.min(0.1, gap / 1000 || 0.016);
    this.last = now;
    this.keepSmooth(gap);
    const before = { ...this.at };
    const dx = Number(this.keys.has("right")) - Number(this.keys.has("left"));
    const dz = Number(this.keys.has("down")) - Number(this.keys.has("up"));
    if (dx || dz) {
      this.depart();
      this.path = [];
      this.bound = null;
      const length = Math.hypot(dx, dz);
      this.at = slide(FLOORS[this.area], this.at, (dx / length) * SPEED * dt, (dz / length) * SPEED * dt);
    } else {
      let left = SPEED * dt;
      while (this.path.length > 0 && left > 0) {
        const next = this.path[0]!;
        const gap = Math.hypot(next.x - this.at.x, next.z - this.at.z);
        if (gap <= left) {
          this.at = { ...next };
          this.path.shift();
          left -= gap;
          if (this.path.length === 0) this.arrive();
        } else {
          this.at = { x: this.at.x + ((next.x - this.at.x) / gap) * left, z: this.at.z + ((next.z - this.at.z) / gap) * left };
          left = 0;
        }
      }
    }
    const moved = Math.hypot(this.at.x - before.x, this.at.z - before.z);
    if (this.open !== this.wantOpen) {
      const step = this.calm ? 1 : dt * 1.1;
      this.swing(THREE.MathUtils.clamp(this.wantOpen, this.open - step, this.open + step));
    }
    if (this.down > 0 && (this.down -= dt) <= 0) this.rae.mood = "think";
    this.turnSafe(dt);
    this.slideDrawers(dt);
    this.shineCup(dt);
    this.face(moved > 0.0005 ? Math.atan2(this.at.x - before.x, this.at.z - before.z) : null, dt);
    this.place();
    this.layTrail(now);
    const steps = Math.floor(this.ground / (STRIDE / 2));
    this.ground += moved;
    if (Math.floor(this.ground / (STRIDE / 2)) > steps) this.events.step(this.underfoot());
    const voice = this.events.voice();
    this.rae.voice = voice?.who === "rae" ? voice.level : null;
    this.rae.update(dt, moved);
    for (const [who, person] of this.suspects) {
      if (WAITING[who].area !== this.area) continue;
      person.voice = voice?.who === who ? voice.level : null;
      this.watchRae(who, person);
      person.update(dt, 0);
    }
    this.moveCamera(this.calm ? 1 : 1 - Math.exp(-(this.here ? 3.2 : 4.5) * dt));
    const ring = this.ring.material as THREE.MeshBasicMaterial;
    ring.opacity = Math.max(0, ring.opacity - dt * (this.path.length ? 0.35 : 3));
    if (this.motes) {
      this.motes.position.set(Math.sin(now / 5200) * 0.15, Math.sin(now / 3900) * 0.08, Math.cos(now / 6100) * 0.12);
    }
    this.renderer.render(this.scene, this.camera);
    this.sendMarkers();
  }

  /** Draws fewer pixels if this phone or computer is struggling to keep up. */
  private keepSmooth(gap: number) {
    // Long gaps mean the page was in the background, not that it was slow.
    if (gap > 500) return;
    this.slow += gap;
    if (++this.counted < 45) return;
    const average = this.slow / this.counted;
    this.slow = this.counted = 0;
    const ratio = this.renderer.getPixelRatio();
    if (average > 26 && ratio > 0.8) {
      this.renderer.setPixelRatio(Math.max(0.75, ratio * 0.8));
      this.resize();
    }
  }

  /** Turns Rae towards where they are walking, or towards the thing they came to see. */
  private face(way: number | null, dt: number) {
    let want = way;
    if (want === null) {
      if (!this.here) return;
      if (this.rae.mood === "cheer" || this.rae.mood === "proud") {
        // Good news is for sharing, so turn to the viewer.
        this.rae.glance = { side: 0, down: 0 };
        this.turnTo(Math.atan2(this.eye.x - this.at.x, this.eye.z - this.at.z), 6, dt);
        return;
      }
      const { look } = PLACES[this.here];
      const to = Math.atan2(look[0] - this.at.x, look[2] - this.at.z);
      // Stand half open to the viewer, so the face can be seen, and let the head do the rest.
      const open = THREE.MathUtils.clamp(to, -1.25, 1.25);
      want = THREE.MathUtils.lerp(to, open, 0.8) * 0.55;
      const side = THREE.MathUtils.euclideanModulo(to - this.heading + Math.PI, Math.PI * 2) - Math.PI;
      const down = Math.atan2(1.75 - look[1], Math.hypot(look[0] - this.at.x, look[2] - this.at.z));
      this.rae.glance = { side: THREE.MathUtils.clamp(side, -0.75, 0.75), down: THREE.MathUtils.clamp(down * 0.6, -0.15, 0.4) };
    }
    this.turnTo(want, way === null ? 6 : 11, dt);
  }

  private underfoot(): Ground {
    const { x, z } = this.at;
    if (this.area === "press") return "rug";
    if (this.area === "suite") return x > -1.6 && x < 2.5 && z > -1.07 && z < 0.97 ? "rug" : "boards";
    if (this.area === "records") return x > -1.75 && x < 2.25 && z > -0.74 && z < 0.5 ? "rug" : "boards";
    if (this.area === "tunnel") return z > -0.4 && z < 1.1 ? "mat" : "concrete";
    if (this.area === "dressing") return x > -2.15 && x < 2.95 && z > -0.92 && z < 0.32 ? "rug" : "tile";
    return x > -1.1 && x < 2 && z > -1.85 && z < 0.75 ? "rug" : "boards";
  }

  /** Suspects keep an eye on Rae. */
  private watchRae(who: SuspectId, person: Person) {
    const spot = WAITING[who];
    const to = Math.atan2(this.at.x - spot.x, this.at.z - spot.z) - spot.heading;
    person.glance = { side: THREE.MathUtils.clamp(to, -0.8, 0.8), down: spot.seated ? -0.12 : 0 };
  }

  private turnTo(want: number, speed: number, dt: number) {
    const turn = THREE.MathUtils.euclideanModulo(want - this.heading + Math.PI, Math.PI * 2) - Math.PI;
    this.heading += turn * (1 - Math.exp(-speed * dt));
  }

  private place() {
    this.rae.group.position.set(this.at.x, 0, this.at.z);
    this.rae.group.rotation.y = this.heading;
    this.lamp.target.position.set(this.at.x, 0.7, this.at.z);
    this.lamp.position.set(this.at.x + 1.3, 4.6, this.at.z + 2.1);
    // More moonlight near the window, and more floodlight near the way out.
    if (this.area !== "museum" && this.area !== "tunnel") this.moon.intensity = 1.5;
    else this.moon.intensity = THREE.MathUtils.clamp(2.6 - (this.area === "tunnel" ? 5.6 - this.at.x : this.at.x + 5) * 0.4, 0.5, 2.6);
    this.moon.target.position.set(this.at.x, 1, this.at.z);
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Tall phones need a wider view to see enough of the room.
    this.camera.fov = w / h < 0.8 ? 50 : w / h < 1.3 ? 46 : 38;
    this.camera.updateProjectionMatrix();
  }

  private moveCamera(ease: number) {
    const tall = this.camera.aspect < 0.8;
    const eye = new THREE.Vector3();
    const aim = new THREE.Vector3();
    if (this.here) {
      const { camera, aim: to } = PLACES[this.here];
      aim.set(...to);
      // On an upright phone the cups would be behind the buttons at the top.
      if (tall && this.here === "shelf") aim.y += 0.17;
      eye.set(...camera).sub(aim).multiplyScalar((tall ? 1.1 : 1) + (this.coverNow.bottom / (this.canvas.clientHeight || 1)) * 0.6).add(aim);
    } else {
      const reach = (tall ? 3.4 : 1.9) + (this.area === "tunnel" ? 0.7 : 0);
      const x = THREE.MathUtils.clamp(this.at.x * 0.8, -reach, reach);
      aim.set(x, tall ? 1.3 : 1.05, this.at.z * 0.35 - 0.5);
      eye.set(x * 0.92, tall ? 3.2 : 3.9, this.at.z * 0.35 + (tall ? 5.6 : 6.5));
    }
    this.eye.lerp(eye, ease);
    this.aim.lerp(aim, ease);
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.aim);
    // Slide the picture so the panel does not hide what Rae is looking at.
    this.coverNow.right += (this.covered.right - this.coverNow.right) * ease;
    this.coverNow.bottom += (this.covered.bottom - this.coverNow.bottom) * ease;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w && h) this.camera.setViewOffset(w, h, this.coverNow.right / 2, this.coverNow.bottom / 2, w, h);
  }

  private sendMarkers() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const at = new Map<PlaceId, MarkerSpot>();
    const point = new THREE.Vector3();
    for (const id of AREAS[this.area].places) {
      point.set(...PLACES[id].marker).project(this.camera);
      const x = ((point.x + 1) / 2) * w;
      const y = ((1 - point.y) / 2) * h;
      at.set(id, {
        x: THREE.MathUtils.clamp(x, EDGE, w - EDGE),
        y: THREE.MathUtils.clamp(y, 88, h - 60),
        side: x < 0 ? "left" : x > w ? "right" : "",
      });
    }
    // Move the ones at the edge down until none of them covers another marker.
    const settled = [...at.values()].filter((spot) => !spot.side);
    for (const spot of [...at.values()].filter((one) => one.side).sort((a, b) => a.y - b.y)) {
      for (const other of [...settled].sort((a, b) => a.y - b.y)) {
        if (Math.abs(other.x - spot.x) < 130 && Math.abs(other.y - spot.y) < 68) spot.y = other.y + 68;
      }
      settled.push(spot);
    }
    this.events.markers(at);
  }

  close() {
    this.gone = true;
    this.renderer.setAnimationLoop(null);
    this.watch.disconnect();
    this.stops.forEach((stop) => stop());
    this.scene.traverse((node) => (node as THREE.Mesh).geometry?.dispose());
    this.renderer.dispose();
  }
}
