// The Top 5 scene: a real ground behind five smoked glass screens. A right answer sends the ball
// through a screen, and the player comes out of the frame. Loaded only by the Top 5 page.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import type { Heading } from "../engine";
import { leatherBall } from "../../../shared/three/ball";
import groundDepth from "./files/ground-depth.jpg";
import groundPhoto from "./files/ground.jpg";
import leather from "../../../shared/three/files/leather.jpg";
import light from "./files/light.hdr?url";
import { BrokenGlass } from "./glass";
import { inkOn } from "./ink";
import { picturesOf, sparePicture } from "./photos";
import { between, calm, easeBoth, Moves, paint, slowDown, standBack, write, type Room } from "../../../shared/three/tools";

export type { Room } from "../../../shared/three/tools";

/** The opening of one screen. The player is taller than it, so the head comes out at the top. */
const WIDTH = 1.5, HEIGHT = 2.02, PLAYER_WIDTH = 1.59, PLAYER_HEIGHT = 2.5;
/** Width divided by height of the ground photo. */
const GROUND_SHAPE = 1.887;
const MISSED_COLOUR = "#3a3f47";

/** Three ways to place the screens, in rank order: x, y and size. The one that shows them largest is used. */
const LAYOUTS = [
  { width: 10.3, height: 2.9, centre: 0.18, spots: [[0, 0.1, 1.16], [-1.9, 0, 1], [1.9, 0, 1], [-3.68, 0, 1], [3.68, 0, 1]] },
  { width: 5.7, height: 5.2, centre: 0.15, spots: [[0, 1.4, 1], [-1.85, 1.3, 1], [1.85, 1.3, 1], [-0.95, -1.25, 1], [0.95, -1.25, 1]] },
  { width: 3.75, height: 7.4, centre: 0.2, spots: [[0, 2.45, 1.02], [-0.88, 0, 0.92], [0.88, 0, 0.92], [-0.88, -2.35, 0.92], [0.88, -2.35, 0.92]] },
] as const;

const TO_SCREEN = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";

type PhotoLayer = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

/** One layer of a player photo. "cut" is the player alone, and the other layer is what was behind them. */
function photoLayer(width: number, height: number, cut: boolean): PhotoLayer {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: !cut,
    uniforms: { map: { value: null }, light: { value: 1 }, show: { value: 0 }, grey: { value: 0 } },
    // The back layer is drawn a little larger than the screen, so its edges never show.
    vertexShader: `varying vec2 v;
      void main() {
        v = ${cut ? "uv" : "vec2(.05, .04) + uv * vec2(.9, .78)"};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `varying vec2 v; uniform sampler2D map; uniform float light, show, grey;
      void main() {
        vec4 c = texture2D(map, v);
        c.rgb = mix(c.rgb, vec3(dot(c.rgb, vec3(.3, .6, .1))) * .6, grey);
        ${cut ? "c.a *= smoothstep(0., .025, v.x) * smoothstep(1., .975, v.x);" : "c.rgb *= mix(.55, 1., smoothstep(0., .5, v.y));"}
        gl_FragColor = vec4(c.rgb * light, c.a * show);
        ${TO_SCREEN}
      }`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}

/** Fills the whole canvas with the ground. Near and far parts slide apart a little as the camera moves. */
function groundBehind(photo: THREE.Texture, depth: THREE.Texture) {
  const uniforms = {
    photo: { value: photo }, depth: { value: depth }, wide: { value: 1 }, slide: { value: new THREE.Vector2() }, dim: { value: 0 }, near: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D photo, depth; uniform float wide, dim, near; uniform vec2 slide;
      const float shape = ${GROUND_SHAPE};
      void main() {
        vec2 fit = wide > shape ? vec2(1., shape / wide) : vec2(wide / shape, 1.);
        vec2 p = (v - .5) * fit * (.93 - near * .05) + .5;
        p += slide * (texture2D(depth, p).r - .35);
        vec3 c = texture2D(photo, p).rgb;
        c *= mix(.34, .86, smoothstep(1.25, .25, length((v - vec2(.5, .52)) * vec2(1.25, 1.15))));
        c = mix(c, vec3(dot(c, vec3(.3, .6, .1))) * vec3(.55, .5, .52), dim);
        gl_FragColor = vec4(c, 1.);
        ${TO_SCREEN}
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

function numberPicture(rank: string) {
  return paint(512, 512, (c) => write(c, { text: rank, x: 256, y: 268, size: 420, room: 480, colour: "#ffffff", align: "center" }));
}

/** The words on a name strip. Two names are written when players are level and neither was named. */
function namePicture(rank: string, names: string[], colour: string) {
  return paint(1024, 272, (c) => {
    write(c, { text: rank, x: 28, y: 142, size: 210, room: 160, colour });
    c.fillStyle = colour;
    c.globalAlpha = 0.45;
    c.fillRect(196, 44, 4, 184);
    c.globalAlpha = 1;
    if (names.length > 1) {
      const gap = 208 / names.length;
      names.forEach((name, i) => write(c, { text: i ? `or ${name}` : name, x: 224, y: 32 + gap * (i + 0.5), size: gap, room: 770, colour }));
      return;
    }
    const words = names[0]!.split(" ");
    const last = words.splice(words.length > 2 ? 1 : words.length - 1).join(" ");
    write(c, { text: words.join(" "), x: 224, y: 74, size: 74, room: 760, colour });
    write(c, { text: last.toUpperCase(), x: 224, y: words.length ? 178 : 142, size: 142, room: 770, colour });
  });
}

function makeScreen(metal: THREE.Material, smoked: THREE.Material, chrome: THREE.Material) {
  const all = new THREE.Group();
  const side = WIDTH / 2 + 0.02, end = HEIGHT / 2 + 0.02;
  // Four bars, so the photo sits inside the frame.
  for (const [x, y, width, height] of [[0, end, WIDTH + 0.08, 0.04], [0, -end, WIDTH + 0.08, 0.04], [-side, 0, 0.04, HEIGHT], [side, 0, 0.04, HEIGHT]] as const) {
    const bar = new THREE.Mesh(new RoundedBoxGeometry(width, height, 0.16, 3, 0.012), metal);
    bar.position.set(x, y, 0);
    all.add(bar);
  }
  const behind = photoLayer(WIDTH, HEIGHT, false);
  behind.position.z = -0.07;
  const player = photoLayer(PLAYER_WIDTH, PLAYER_HEIGHT, true);
  player.position.set(0, (PLAYER_HEIGHT - HEIGHT) / 2, 0.12);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(WIDTH, HEIGHT, 0.02), smoked);
  pane.position.z = 0.05;
  const number = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ transparent: true }));
  number.position.z = 0.07;

  const strip = new THREE.Group();
  strip.position.set(0, -HEIGHT / 2 + 0.17, 0.24);
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(WIDTH + 0.16, 0.44, 0.05, 3, 0.012),
    new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.25 }),
  );
  const trim = new THREE.Mesh(new THREE.BoxGeometry(WIDTH + 0.17, 0.016, 0.056), chrome);
  trim.position.y = 0.22;
  const words = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH + 0.12, 0.42), new THREE.MeshBasicMaterial({ transparent: true }));
  words.position.z = 0.032;
  strip.add(base, trim, words);
  all.add(behind, player, pane, number, strip);
  return { all, behind, player, pane, number, strip, base, words, rank: "", home: new THREE.Vector3(), size: 1, turn: 0, kick: 0, sway: between(0, 6) };
}

/** "use" is called with the picture when it arrives. */
interface Photo { picture?: THREE.Texture; use: (picture: THREE.Texture) => void }

export interface MatchScene {
  /** Puts up five closed screens. Places already named are open. */
  begin(heading: Heading, found: string[]): void;
  right(place: number, name: string, last: boolean): void;
  wrong(): void;
  hint(place: number): void;
  /** Opens a screen in grey at the end of a round. */
  missed(place: number, names: string[]): void;
  fit(room: Room): void;
  stop(): void;
}

/** Starts the scene on a canvas. Fails if the device cannot draw 3D. */
export async function startScene(canvas: HTMLCanvasElement): Promise<MatchScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;

  const loader = new THREE.TextureLoader();
  const colourPicture = async (url: string) => {
    const picture = await loader.loadAsync(url);
    picture.colorSpace = THREE.SRGBColorSpace;
    picture.anisotropy = 8;
    return picture;
  };
  let loaded;
  try {
    loaded = await Promise.all([
      colourPicture(groundPhoto),
      loader.loadAsync(groundDepth),
      loader.loadAsync(leather),
      new HDRLoader().loadAsync(light),
      colourPicture(sparePicture),
      document.fonts.load('700 40px "Barlow Condensed"'),
    ]);
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  const [ground, depth, bumps, sky, spare] = loaded;

  const scene = new THREE.Scene();
  sky.mapping = THREE.EquirectangularReflectionMapping;
  const maker = new THREE.PMREMGenerator(renderer);
  scene.environment = maker.fromEquirectangular(sky).texture;
  scene.environmentIntensity = 0.55;
  maker.dispose();
  sky.dispose();
  const sun = new THREE.DirectionalLight("#fff1da", 2.2);
  sun.position.set(-4, 6, 7);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const backdrop = groundBehind(ground, depth);

  const smoked = new THREE.MeshPhysicalMaterial({
    color: "#0a0e14", roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.8, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.8,
  });
  const metal = new THREE.MeshStandardMaterial({ color: "#2a2e35", metalness: 0.95, roughness: 0.32, envMapIntensity: 1.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#d5dae0", metalness: 1, roughness: 0.18, envMapIntensity: 1.5 });
  const screens = Array.from({ length: 5 }, () => makeScreen(metal, smoked, chrome));
  const glass = new BrokenGlass();
  const ball = leatherBall(bumps);
  ball.scale.setScalar(0.15);
  ball.visible = false;
  scene.add(sun, backdrop.mesh, ...screens.map((screen) => screen.all), glass.mesh, ball);

  const moves = new Moves();
  const stand = new THREE.Vector3();
  const pointer = new THREE.Vector2(), lean = new THREE.Vector2();
  let teamColour = "#ffffff";
  let shake = 0, dim = 0, near = 0;
  let placed = false;

  /** The photos of this round, and nothing older, so a long visit does not fill the memory. */
  let photos = new Map<string, Photo>();
  function fetchPhoto(url: string) {
    if (photos.has(url)) return;
    const round = photos;
    const photo: Photo = { use: () => {} };
    photos.set(url, photo);
    colourPicture(url).then((picture) => {
      if (round !== photos) {
        picture.dispose();
        return;
      }
      photo.picture = picture;
      photo.use(picture);
    }, () => console.warn("A photo did not load", url));
  }
  function dropPhotos() {
    for (const { picture } of photos.values()) picture?.dispose();
    photos = new Map();
  }

  /** Puts a photo on a layer, now or when it arrives. If it never does, the layer stays as it was. */
  function hang(layer: PhotoLayer, url: string) {
    const photo = photos.get(url)!;
    photo.use = (picture) => {
      layer.material.uniforms.map!.value = picture;
      layer.visible = true;
    };
    if (photo.picture) photo.use(photo.picture);
  }

  function open(place: number, names: string[], missed: boolean) {
    const screen = screens[place]!;
    const { back, front } = picturesOf(names[0]!);
    if (back !== sparePicture) hang(screen.behind, back);
    if (front) hang(screen.player, front);
    screen.pane.visible = screen.number.visible = false;
    screen.words.material.map = namePicture(screen.rank, names, missed ? "#ffffff" : inkOn(teamColour));
    screen.words.material.needsUpdate = true;
    screen.base.material.color.set(missed ? MISSED_COLOUR : teamColour);
    screen.strip.visible = true;
    screen.behind.material.uniforms.show!.value = 1;
    for (const layer of [screen.behind, screen.player]) layer.material.uniforms.grey!.value = missed ? 0.85 : 0;
    const player = screen.player.material.uniforms;
    moves.add(calm ? 0.01 : 0.5, (k) => {
      player.show!.value = Math.min(1, k * 3);
      player.light!.value = missed ? 0.8 : 1 + (1 - k) * 0.7;
      screen.player.position.z = -0.04 + slowDown(k) * 0.16;
    });
    screen.strip.scale.x = 0.001;
    moves.add(calm ? 0.01 : 0.45, (k) => (screen.strip.scale.x = Math.max(0.001, slowDown(k))), { wait: calm ? 0 : 0.2 });
  }

  function close(place: number, rank: string) {
    const screen = screens[place]!;
    screen.rank = rank;
    screen.turn = screen.kick = 0;
    screen.number.material.map?.dispose();
    screen.number.material.map = numberPicture(rank);
    screen.number.material.needsUpdate = true;
    screen.words.material.map?.dispose();
    screen.pane.visible = screen.number.visible = true;
    screen.strip.visible = false;
    screen.behind.material.uniforms.map!.value = spare;
    screen.behind.material.uniforms.show!.value = 0;
    screen.player.material.uniforms.show!.value = 0;
    // Hidden until its photo arrives, or for good when there is none.
    screen.player.visible = false;
  }

  function update(passed: number, time: number) {
    moves.update(passed);
    glass.update(passed);
    shake = Math.max(0, shake - passed * 1.6);
    const ease = Math.min(1, passed * 4);
    if (!calm) {
      lean.x += (pointer.x + Math.sin(time * 0.35) * 0.5 - lean.x) * ease;
      lean.y += (pointer.y - lean.y) * ease;
    }
    backdrop.uniforms.slide.value.set(-lean.x * 0.02, lean.y * 0.012);
    backdrop.uniforms.dim.value = dim * 0.8;
    backdrop.uniforms.near.value = near;
    for (const screen of screens) {
      const { all, home } = screen;
      const float = calm ? 0 : Math.sin(time * 0.6 + screen.sway) * 0.012;
      all.position.set(home.x, home.y + float, home.z - screen.kick * 0.5);
      all.rotation.y = -home.x * 0.045 + lean.x * 0.05 + screen.turn;
    }
    camera.position.set(
      stand.x + lean.x * 0.55 + between(-1, 1) * shake * 0.06,
      stand.y - lean.y * 0.2 + between(-1, 1) * shake * 0.06,
      stand.z - near * 0.3,
    );
    camera.lookAt(0, stand.y, 0);
    renderer.render(scene, camera);
  }

  let room: Room = { width: 1, height: 1, top: 0, bottom: 0 };
  let detail = 1;
  function fit(next: Room) {
    room = next;
    renderer.setPixelRatio(Math.min(devicePixelRatio, room.width > 900 ? 1.5 : 2) * detail);
    renderer.setSize(room.width, room.height, false);
    camera.aspect = backdrop.uniforms.wide.value = room.width / room.height;
    camera.updateProjectionMatrix();
    const options = LAYOUTS.map((layout) => ({ layout, stand: standBack(camera, room, layout.width, layout.height, layout.centre) }));
    const best = options.reduce((a, b) => (b.stand.z < a.stand.z ? b : a));
    stand.copy(best.stand);
    screens.forEach((screen, i) => {
      const [x, y, size] = best.layout.spots[i]!;
      screen.home.set(x, y, 0);
      screen.size = size;
      screen.all.scale.setScalar(size);
    });
    placed = true;
  }

  const follow = (event: PointerEvent) => pointer.set((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
  addEventListener("pointermove", follow);

  let before = performance.now(), time = 0, slow = 0;
  renderer.setAnimationLoop((now: number) => {
    const passed = Math.min(0.05, Math.max(0, now - before) / 1000);
    before = now;
    if (!placed) return;
    time += passed;
    update(passed, time);
    // On a slow phone or laptop, draw fewer dots so it stays smooth.
    slow = passed > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && detail > 0.5) {
      detail -= 0.25;
      slow = 0;
      fit(room);
    }
  });

  return {
    begin(heading, found) {
      moves.clear();
      dropPhotos();
      ball.visible = glass.mesh.visible = false;
      dim = near = shake = 0;
      teamColour = heading.colour;
      heading.places.forEach(({ rank, names }, i) => {
        close(i, rank);
        // Fetch the photos now, so each one is ready when its player is named.
        for (const { back, front } of names.map(picturesOf)) {
          if (back !== sparePicture) fetchPhoto(back);
          if (front) fetchPhoto(front);
        }
        const named = names.find((name) => found.includes(name));
        if (named) open(i, [named], false);
      });
    },
    right(place, name, last) {
      if (calm) {
        open(place, [name], false);
        return;
      }
      const screen = screens[place]!;
      const from = new THREE.Vector3(between(-1.5, 1.5), -0.6, -26);
      const to = screen.home.clone().add(new THREE.Vector3(0, 0.1, 0.05));
      ball.visible = true;
      moves.add(0.62, (k) => {
        ball.position.lerpVectors(from, to, k);
        ball.position.y += Math.sin(k * Math.PI) * 2.6;
        ball.rotation.set(k * 22, 0.5, 0.35);
      }, {
        then() {
          glass.smash(screen.all.position, WIDTH * screen.size, HEIGHT * screen.size);
          open(place, [name], false);
          shake = 0.5;
          moves.add(0.5, (k) => (screen.kick = Math.sin(k * Math.PI) * (1 - k)));
          moves.add(0.8, (k) => {
            ball.position.set(to.x + k * 1.1, to.y + k * 1.1 - k * k * 6, to.z + k * 3.2);
            ball.rotation.x += 0.12;
          }, { then: () => (ball.visible = false) });
        },
      });
      if (!last) return;
      moves.add(1.2, (k) => (near = easeBoth(k)), { wait: 1.6 });
      screens.forEach((other, i) => moves.add(0.7, (k) => (other.turn = Math.sin(k * Math.PI) * 0.35), { wait: 1.6 + i * 0.1 }));
    },
    wrong() {
      shake = calm ? 0 : 0.35;
      moves.add(1, (k) => (dim = 1 - k));
    },
    hint(place) {
      if (!calm) moves.add(0.9, (k) => (screens[place]!.kick = -Math.sin(k * Math.PI) * 0.8));
    },
    missed(place, names) {
      moves.add(0.01, () => {}, { then: () => open(place, names, true), wait: calm ? 0 : place * 0.1 });
    },
    fit,
    stop() {
      renderer.setAnimationLoop(null);
      removeEventListener("pointermove", follow);
      dropPhotos();
      renderer.dispose();
    },
  };
}
