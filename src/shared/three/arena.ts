// The night match that every page is played in front of. The home page shows the 3D title,
// and the games show the wicket, where the bat hits a six or the stumps go flying.
import * as THREE from "three";
import { leatherBall } from "./ball";
import leather from "./files/leather.jpg";
import woodPhoto from "./files/wood.jpg";
import { makeGround } from "./ground";
import { makeBat, makeStumps } from "./kit";
import { CAPITAL, glowing, shine, solidWord, widthOf } from "./letters";
import { lightRing, Sparks, Trail } from "./sparks";
import { floodlitReflections, makeStage } from "./stage";
import { between, calm, Moves, slowDown } from "./tools";

export type View = "title" | "wicket";
/** Where on the page the view must fit, in pixels from the top left of the window. */
export interface Frame { x: number; y: number; width: number; height: number }

const BALL_SIZE = 0.045;
const STUMPS_AT = 0.27, BAT_AT = new THREE.Vector3(-0.2, 0.02, 0.75);
/** What the camera must show of the wicket. */
const WICKET = { width: 1.5, height: 1.35, centre: new THREE.Vector3(0, 0.56, 0.3), eye: new THREE.Vector3(-0.4, 0.8, 4.5) };

/** Goes a little too far and then settles. */
const pop = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

function makeTitle(ball: THREE.Group) {
  const size = 1.5, rise = size * CAPITAL;
  const gold = glowing("#ffb42e", "#ff6a08", 2.4, rise);
  const all = new THREE.Group();
  const words = [solidWord("RAZOR", size, 0.26, gold), solidWord("RAE", size, 0.26, gold)] as const;
  all.add(...words);
  // The ball stands in for the O.
  const ring = words[0].children[3]!;
  ring.children[0]!.visible = false;
  ball.scale.setScalar(rise * 0.5);
  ball.position.y = rise / 2;
  ring.add(ball);
  const letters = words.flatMap((word) => word.children);
  const wide = [widthOf("RAZOR", size), widthOf("RAE", size)] as const;
  const gap = size * 0.24;
  let height = rise, width = 0;
  return {
    all,
    letters,
    /** One line when there is room for it, and two when there is not. */
    arrange(shape: number) {
      const oneLine = shape > 1.75;
      const whole = wide[0] + gap + wide[1];
      words[0].position.set(oneLine ? (wide[0] - whole) / 2 : 0, oneLine ? 0 : rise + 0.3, 0);
      words[1].position.set(oneLine ? (whole - wide[1]) / 2 : 0, 0, 0);
      width = oneLine ? whole : wide[0];
      height = oneLine ? rise : rise * 2 + 0.3;
      return { width: width + 0.5, height: height + 0.35, centre: height / 2 };
    },
  };
}

/**
 * Starts the scene on a canvas. "frame" is asked before every picture, so the view
 * follows the page. When it gives nothing, the scene is covered up and is not drawn. */
export async function startArena(canvas: HTMLCanvasElement, view: View, frame: () => Frame | undefined, day: boolean) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 900);
  const stage = makeStage(canvas, scene, camera, { glow: 0.5, toneMapping: THREE.ACESFilmicToneMapping });
  stage.renderer.shadowMap.enabled = true;
  scene.environment = floodlitReflections(stage.renderer);
  scene.environmentIntensity = 0.55;

  const loader = new THREE.TextureLoader();
  let loaded;
  try {
    loaded = await Promise.all([loader.loadAsync(leather), loader.loadAsync(woodPhoto), document.fonts.load('700 40px "Barlow Condensed"').then(() => makeGround(loader))]);
  } catch (error) {
    stage.stop();
    throw error;
  }
  const [bumps, wood, ground] = loaded;
  wood.colorSpace = THREE.SRGBColorSpace;
  wood.anisotropy = 8;
  scene.add(ground.all);

  const moves = new Moves();
  const sparks = new Sparks(), trail = new Trail(), ring = lightRing("#ffcf7a");
  const ball = leatherBall(bumps);
  ball.traverse((part) => (part.castShadow = true));
  scene.add(sparks.mesh, trail.mesh, ring.mesh);

  const title = view === "title" ? makeTitle(ball) : undefined;
  const bat = makeBat(wood), wicket = makeStumps(wood);
  const six = solidWord("SIX!", 0.42, 0.09, glowing("#ffb42e", "#ff6a08", 2.6, 0.42 * CAPITAL));
  const out = solidWord("OUT!", 0.42, 0.09, glowing("#ff4a34", "#ff1e10", 2.6, 0.42 * CAPITAL));
  const flash = new THREE.PointLight("#ffb45a", 0, 6);
  if (title) {
    title.all.position.set(0, 0.95, 0);
    scene.add(title.all);
  } else {
    ball.scale.setScalar(BALL_SIZE);
    ball.visible = false;
    wicket.all.position.x = STUMPS_AT;
    six.position.set(-0.1, 0.62, -0.7);
    out.position.set(-0.1, 0.62, -0.7);
    scene.add(ball, bat, wicket.all, six, out, flash);
  }

  let shake = 0, joy = 0, time = 0;

  function rest() {
    moves.clear();
    bat.position.copy(BAT_AT);
    bat.rotation.set(0.1, 0.18, 0.16);
    wicket.stumps.forEach((stump, i) => {
      stump.position.set((i - 1) * 0.095, 0, 0);
      stump.rotation.set(0, 0, 0);
    });
    wicket.bails.forEach((bail, i) => {
      bail.position.set((i - 0.5) * 0.095, 0.73, 0);
      bail.rotation.set(0, 0, 0);
    });
    wicket.led.emissiveIntensity = 0.35;
    six.visible = out.visible = false;
    ball.visible = !!title;
    flash.intensity = 0;
    ring.set(1);
    trail.end();
  }
  rest();

  /** The word jumps up letter by letter, stays, and shrinks away. */
  function shout(word: THREE.Group, wait: number) {
    moves.add(0.001, () => {}, { wait, then: () => (word.visible = true) });
    word.children.forEach((letter, i) => {
      letter.scale.setScalar(0.001);
      moves.add(0.3, (k) => {
        letter.scale.setScalar(Math.max(0.001, pop(k)));
        letter.rotation.y = (1 - k) * -1.6;
        letter.position.y = Math.sin(k * Math.PI) * 0.1;
      }, { wait: wait + i * 0.05 });
      moves.add(0.22, (k) => letter.scale.setScalar(Math.max(0.001, 1 - k * k)), { wait: wait + 0.95 + i * 0.03 });
    });
    moves.add(0.001, () => {}, { wait: wait + 1.35, then: () => (word.visible = false) });
  }

  function hitLight(at: THREE.Vector3, colour: string, power: number) {
    flash.color.set(colour);
    flash.position.copy(at).add(new THREE.Vector3(0, 0.1, 0.4));
    moves.add(0.5, (k) => (flash.intensity = power * (1 - k) ** 2));
  }

  /** The ball leaves the bowler, bounces once and reaches "to". */
  function bowl(to: THREE.Vector3, seconds: number, then: () => void) {
    const from = new THREE.Vector3(-0.25, 1.75, 6), bounce = new THREE.Vector3(-0.05, BALL_SIZE, 2.4);
    ball.visible = true;
    ball.position.copy(from);
    trail.begin(from, "#ff7a3c");
    moves.add(seconds, (k) => {
      if (k < 0.6) {
        const part = k / 0.6;
        ball.position.lerpVectors(from, bounce, part);
        ball.position.y = from.y + (bounce.y - from.y) * part ** 1.7;
      } else {
        const part = (k - 0.6) / 0.4;
        ball.position.lerpVectors(bounce, to, part);
        ball.position.y = bounce.y + (to.y - bounce.y) * slowDown(part);
      }
      ball.rotation.set(k * 14, 0.4, 0.3);
    }, { then });
  }

  const shown = { width: 0, height: 0, shape: 0 };
  let box = { width: WICKET.width, height: WICKET.height };
  const centre = WICKET.centre.clone(), eye = WICKET.eye.clone(), aim = new THREE.Vector3();
  const pointer = new THREE.Vector2(), lean = new THREE.Vector2();
  const follow = (event: PointerEvent) => pointer.set((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
  addEventListener("pointermove", follow);

  /** Points the camera so the title or the wicket fills the free part of the page. */
  function look(passed: number, free: Frame) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    if (width !== shown.width || height !== shown.height) {
      stage.resize(width, height);
      Object.assign(shown, { width, height });
    }
    const shape = free.width / Math.max(1, free.height);
    if (title && shape !== shown.shape) {
      shown.shape = shape;
      const fits = title.arrange(shape);
      box = fits;
      centre.set(0, title.all.position.y + fits.centre, 0);
      eye.set(0, 0.55, 5.4);
    }
    const ease = Math.min(1, passed * 3);
    if (!calm) {
      lean.x += (pointer.x + Math.sin(time * 0.3) * 0.5 - lean.x) * ease;
      lean.y += (pointer.y - lean.y) * ease;
    }
    const wobble = shake * shake * 0.09;
    camera.position.set(
      eye.x + lean.x * (title ? 0.7 : 0.28) + Math.sin(time * 51) * wobble,
      eye.y - lean.y * 0.12 + Math.sin(time * 69) * wobble,
      eye.z,
    );
    const far = eye.distanceTo(centre);
    // How many pixels one metre covers at a distance of one metre.
    const zoom = Math.max(height * 0.45, Math.min((free.height * far) / box.height, (free.width * far) / box.width));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / 2 / zoom));
    camera.aspect = width / height;
    camera.setViewOffset(width, height, width / 2 - (free.x + free.width / 2), height / 2 - (free.y + free.height / 2), width, height);
    camera.lookAt(aim.copy(centre));
    sparks.scale = trail.scale = zoom * stage.renderer.getPixelRatio();
  }

  function update(passed: number): boolean {
    const free = frame();
    if (!free) return false;
    time += passed;
    moves.update(passed);
    shake = Math.max(0, shake - passed * 1.8);
    joy = Math.max(0, joy - passed * 0.55);
    ground.joy = Math.min(1, joy);
    ground.update(calm ? passed * 0.15 : passed);
    shine.value = calm ? 0 : time;
    sparks.update(passed);
    trail.update(passed, ball.position, BALL_SIZE);
    if (title) {
      ball.rotation.y += passed * (calm ? 0 : 0.7);
      ball.rotation.z = 0.42;
      ball.rotation.x = 0.35;
      if (!calm) title.letters.forEach((letter, i) => (letter.rotation.y = Math.sin(time * 0.9 - i * 0.35) * 0.13));
    } else if (!calm && !ball.visible) {
      bat.rotation.z = 0.16 + Math.sin(time * 1.4) * 0.02;
    }
    look(passed, free);
    return true;
  }

  if (title && !calm) {
    title.letters.forEach((letter, i) => {
      letter.position.y = 5;
      moves.add(0.7, (k) => (letter.position.y = (1 - pop(k)) * 5), { wait: 0.15 + i * 0.07 });
    });
    joy = 1;
  }

  ground.setDay(day);
  look(0, frame() ?? { x: 0, y: 0, width: innerWidth, height: innerHeight });
  // Prepare the materials before the first picture, so the page does not stutter.
  await stage.renderer.compileAsync(scene, camera);
  stage.start(update);

  return {
    setDay: ground.setDay,
    six() {
      if (calm || title) return;
      rest();
      sparks.clear();
      const contact = new THREE.Vector3(BAT_AT.x + 0.02, 0.34, BAT_AT.z + 0.12);
      moves.add(0.16, (k) => {
        bat.rotation.x = 0.1 - k * 0.9;
        bat.position.y = BAT_AT.y + k * 0.16;
      });
      moves.add(0.34, (k) => {
        bat.rotation.x = -0.8 + slowDown(k) * 2.5;
        bat.rotation.z = 0.16 - slowDown(k) * 0.5;
        bat.position.y = BAT_AT.y + 0.16 + slowDown(k) * 0.34;
      }, { wait: 0.16 });
      moves.add(0.5, (k) => {
        bat.rotation.x = 1.7 + (0.1 - 1.7) * slowDown(k);
        bat.rotation.z = -0.34 + 0.5 * slowDown(k);
        bat.position.y = BAT_AT.y + 0.5 * (1 - slowDown(k));
      }, { wait: 0.8 });
      bowl(contact, 0.24, () => {
        shake = 0.7;
        joy = 1.3;
        sparks.burst(contact, ["#ffd27a", "#ff8a2a", "#fff3d0"], 60, 3.4);
        hitLight(contact, "#ffb45a", 9);
        ring.tint("#ffcf7a");
        ring.mesh.position.copy(contact);
        ring.mesh.rotation.set(0, 0, 0);
        ring.mesh.scale.setScalar(2.4);
        moves.add(0.45, (k) => ring.set(slowDown(k)));
        trail.begin(contact, "#ffc05a");
        const away = new THREE.Vector3(-1.5, 2.5, 6.2);
        moves.add(0.5, (k) => {
          ball.position.lerpVectors(contact, away, k ** 1.25);
          ball.position.y += Math.sin(k * Math.PI) * 0.35;
          ball.rotation.x -= 0.4;
        }, {
          then() {
            ball.visible = false;
            trail.end();
          },
        });
      });
      shout(six, 0.3);
    },
    bowled() {
      if (calm || title) return;
      rest();
      sparks.clear();
      const target = new THREE.Vector3(STUMPS_AT - 0.02, 0.45, 0.05);
      moves.add(0.3, (k) => (bat.rotation.x = 0.1 - Math.sin(k * Math.PI) * 0.5));
      bowl(target, 0.36, () => {
        shake = 0.8;
        joy = 0.4;
        wicket.led.emissiveIntensity = 5;
        sparks.burst(target, ["#ff5a3c", "#ffb27a"], 36, 2.4);
        hitLight(target, "#ff3018", 7);
        ring.tint("#ff5a3c");
        ring.mesh.position.copy(target);
        ring.mesh.scale.setScalar(1.8);
        moves.add(0.4, (k) => ring.set(slowDown(k)));
        const fall = [-0.5, -1.25, -0.75], lean3 = [0.35, -0.05, -0.5];
        moves.add(0.55, (k) => {
          wicket.stumps.forEach((stump, i) => {
            stump.rotation.x = fall[i]! * slowDown(k);
            stump.rotation.z = lean3[i]! * slowDown(k);
            if (i === 1) stump.position.set(0, Math.sin(k * Math.PI) * 0.3, -k * 0.9);
          });
        });
        const speed = wicket.bails.map((_, i) => new THREE.Vector3((i ? 1 : -1) * between(0.35, 0.8), between(2, 2.8), between(-0.9, 0.6)));
        const start = wicket.bails.map((bail) => bail.position.clone());
        moves.add(0.95, (k) => {
          const t = k * 0.95;
          wicket.bails.forEach((bail, i) => {
            bail.position.copy(start[i]!).addScaledVector(speed[i]!, t);
            bail.position.y = Math.max(0.012, bail.position.y - 4.9 * t * t);
            if (bail.position.y > 0.02) bail.rotation.set(t * 17, t * 9, t * 13);
          });
        });
        const from = target.clone(), to = new THREE.Vector3(0.75, 0.9, -5);
        moves.add(0.5, (k) => ball.position.lerpVectors(from, to, k), {
          then() {
            ball.visible = false;
            trail.end();
          },
        });
        moves.add(0.001, () => {}, { wait: 1.5, then: rest });
      });
      shout(out, 0.42);
    },
    stop() {
      removeEventListener("pointermove", follow);
      stage.stop();
    },
  };
}

export type Arena = Awaited<ReturnType<typeof startArena>>;
