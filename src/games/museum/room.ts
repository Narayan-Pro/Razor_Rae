// The museum in 3D: the baked room, the lights on Rae, the camera and the walking.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import curatorUrl from "./files/curator.glb?url";
import floorUrl from "./files/floor.jpg";
import propsUrl from "./files/props.jpg";
import raeUrl from "./files/rae.glb?url";
import roomUrl from "./files/room.glb?url";
import wallsUrl from "./files/walls.jpg";
import { CURATOR, FLOOR, PLACES, START } from "./places";
import type { Face, PlaceId } from "./plot";
import { loadLooks, MEHRA, Person, RAE, STRIDE, type Mood } from "./person";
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

interface Events {
  /** Rae has walked up to a place. */
  arrive(id: PlaceId): void;
  /** Rae has started to walk away. */
  leave(): void;
  /** A foot has come down, on the rug or on the boards. */
  step(rug: boolean): void;
  /** Who is speaking right now, and how loudly. */
  voice(): { who: string; level: number } | null;
  /** Where each marker goes on the screen now, in CSS pixels. Places out of sight wait at the edge. */
  markers(at: Map<PlaceId, MarkerSpot>): void;
}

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
  private camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  private rae!: Person;
  private curator!: Person;
  /** While this is on, Rae stays put. */
  private held = false;
  /** How far Rae has walked, in metres. */
  private ground = 0;
  private board!: ReturnType<typeof wordsTexture>;
  private motes?: THREE.Points;
  private at: Spot = { ...START };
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
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(canvas);
  }

  async load(rows: BoardRow[]) {
    const models = new GLTFLoader();
    const pictures = new THREE.TextureLoader();
    const [room, rae, looks, curator, curatorLooks, floor, walls, props] = await Promise.all([
      models.loadAsync(roomUrl),
      models.loadAsync(raeUrl),
      loadLooks(RAE),
      models.loadAsync(curatorUrl),
      loadLooks(MEHRA),
      ...[floorUrl, wallsUrl, propsUrl].map((url) => pictures.loadAsync(url)),
      // The signs can fall back to another font, so a font that fails must not stop the game.
      ...[700, 800].map((weight) => document.fonts.load(`${weight} 40px ${FONT}`).catch(() => [])),
    ]);
    if (this.gone) return;
    for (const [name, map] of Object.entries({ floor, walls, props }) as [string, THREE.Texture][]) {
      map.flipY = false;
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const mesh = room.scene.getObjectByName(name) as THREE.Mesh;
      mesh.material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
      this.scene.add(mesh);
    }
    this.light();
    this.glass();
    this.night();
    this.tunnel();
    this.signs(rows);
    this.dust();

    this.rae = new Person(rae, looks, this.calm);
    this.curator = new Person(curator, curatorLooks, this.calm);
    this.curator.group.position.set(CURATOR.x, 0, CURATOR.z);
    this.curator.group.rotation.y = CURATOR.heading;
    this.curator.mood = "think";
    this.curator.setFace("worried");
    this.scene.add(this.rae.group, this.curator.group, this.shadowUnder(CURATOR));
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.21, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }),
    );
    this.ring.position.y = 0.02;
    this.scene.add(this.ring);
    this.listen();
    this.resize();
    this.moveCamera(1);
    this.place();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  private light() {
    const mirror = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = mirror.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    mirror.dispose();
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
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 6.1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42 }));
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
      this.scene.add(mesh);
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
      this.scene.add(mesh);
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
    this.scene.add(view);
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
    this.scene.add(this.doorway);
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
    this.scene.add(this.motes);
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
      if (!way || typing || this.held || event.ctrlKey || event.metaKey || event.altKey) return;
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
      if (hit) this.walkTo({ x: THREE.MathUtils.clamp(hit.x, FLOOR.minX, FLOOR.maxX), z: THREE.MathUtils.clamp(hit.z, FLOOR.minZ, FLOOR.maxZ) });
    };
    this.canvas.addEventListener("pointerdown", press);
  }

  private depart() {
    if (!this.here) return;
    this.here = null;
    this.rae.mood = "rest";
    this.rae.glance = { side: 0, down: 0 };
    this.rae.setFace("smirk");
    this.events.leave();
  }

  walkTo(spot: Spot) {
    this.depart();
    this.bound = null;
    this.path = findPath(FLOOR, this.at, spot);
    const end = this.path.at(-1);
    if (end) {
      this.ring.position.set(end.x, 0.02, end.z);
      (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.9;
    }
  }

  visit(id: PlaceId) {
    if (this.here === id) return;
    this.depart();
    this.path = findPath(FLOOR, this.at, PLACES[id].stand);
    this.bound = id;
    if (this.path.length === 0) this.arrive();
  }

  /** Lets Rae go back to looking around the whole room. */
  stepBack() {
    this.depart();
  }

  react(mood: Mood, face: Face) {
    this.rae.mood = mood;
    this.rae.setFace(face);
  }

  curatorReact(mood: Mood, face: Face) {
    this.curator.mood = mood;
    this.curator.setFace(face);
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
      this.at = slide(FLOOR, this.at, (dx / length) * SPEED * dt, (dz / length) * SPEED * dt);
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
    this.face(moved > 0.0005 ? Math.atan2(this.at.x - before.x, this.at.z - before.z) : null, dt);
    this.place();
    const steps = Math.floor(this.ground / (STRIDE / 2));
    this.ground += moved;
    if (Math.floor(this.ground / (STRIDE / 2)) > steps) this.events.step(this.at.x > -1.1 && this.at.x < 2 && this.at.z > -1.85 && this.at.z < 0.75);
    const voice = this.events.voice();
    this.rae.voice = voice?.who === "rae" ? voice.level : null;
    this.curator.voice = voice?.who === "curator" ? voice.level : null;
    this.rae.update(dt, moved);
    this.watchRae();
    this.curator.update(dt, 0);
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

  /** The curator keeps an eye on Rae. */
  private watchRae() {
    const to = Math.atan2(this.at.x - CURATOR.x, this.at.z - CURATOR.z) - CURATOR.heading;
    this.curator.glance = { side: THREE.MathUtils.clamp(to, -0.8, 0.8), down: 0 };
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
    // More moonlight near the window.
    this.moon.intensity = THREE.MathUtils.clamp(2.6 - (this.at.x + 5) * 0.4, 0.5, 2.6);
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
      eye.set(...camera).sub(aim).multiplyScalar((tall ? 1.1 : 1) + (this.coverNow.bottom / (this.canvas.clientHeight || 1)) * 0.6).add(aim);
    } else {
      const x = THREE.MathUtils.clamp(this.at.x * 0.8, tall ? -3.4 : -1.9, tall ? 3.4 : 1.9);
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
    for (const [id, { marker }] of Object.entries(PLACES) as [PlaceId, (typeof PLACES)[PlaceId]][]) {
      point.set(...marker).project(this.camera);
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
