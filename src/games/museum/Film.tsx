// The films of the story: pictures that the camera drifts through while Rae talks. There is one at the start and one at the end.
import { useEffect, useRef, useState } from "react";
import { effect, fetchSound, fetchVoices, hush, quiet, say, type Effect } from "./audio";
import { FILM_SCENES, LINES, type EndScene, type FilmScene } from "./lines";
import { Words } from "./Speech";

const PICTURES = import.meta.glob<string>("./files/film/*.jpg", { eager: true, import: "default", query: "?url" });

export type PictureId = FilmScene | EndScene;

interface Move {
  /** Where the camera slides from and to, in small shares of the picture's width and height. */
  from: readonly [x: number, y: number];
  to: readonly [x: number, y: number];
  /** How close it starts and ends. */
  zoom: readonly [from: number, to: number];
  sound?: Effect;
}

const MOVES: Record<PictureId, Move> = {
  ground: { from: [0, -0.6], to: [0, 0.5], zoom: [1.0, 1.07], sound: "floodlights" },
  cup: { from: [-0.9, 0.1], to: [0.9, -0.1], zoom: [1.02, 1.1], sound: "shimmer" },
  rae: { from: [0.8, 0], to: [-0.6, 0], zoom: [1.0, 1.08] },
  visitor: { from: [-0.8, 0], to: [0.7, 0], zoom: [1.08, 1.0], sound: "footsteps" },
  empty: { from: [0.7, 0], to: [-0.7, 0.1], zoom: [1.0, 1.1], sound: "sting" },
  five: { from: [-0.9, 0], to: [0.9, 0], zoom: [1.1, 1.0], sound: "sting" },
  buyer: { from: [0.8, 0], to: [-0.6, 0], zoom: [1.0, 1.08], sound: "door" },
  accused: { from: [-0.7, 0], to: [0.7, 0], zoom: [1.0, 1.06], sound: "sting" },
  caught: { from: [-0.8, 0], to: [0.8, 0], zoom: [1.08, 1.0], sound: "siren" },
  free: { from: [0.7, 0], to: [-0.6, 0], zoom: [1.0, 1.08], sound: "crowd" },
  final: { from: [-0.6, 0.3], to: [0.6, -0.1], zoom: [1.08, 1.0], sound: "crowd" },
};

type Shape = "wide" | "tall";
const shapeNow = (): Shape => (innerWidth / innerHeight < 0.8 ? "tall" : "wide");

type Pair = [picture: HTMLImageElement, depth: HTMLImageElement];
const pairs = new Map<string, Promise<Pair>>();

function fetchPair(scene: PictureId, shape: Shape): Promise<Pair> {
  const name = `${scene}-${shape}`;
  let pair = pairs.get(name);
  if (!pair) {
    const load = async (file: string) => {
      const image = new Image();
      image.src = PICTURES[`./files/film/${file}.jpg`]!;
      await image.decode();
      return image;
    };
    pair = Promise.all([load(name), load(`${name}-depth`)]);
    // A failed download is tried again next time.
    pair.catch(() => pairs.delete(name));
    pairs.set(name, pair);
  }
  return pair;
}

/** Starts to download pictures, so that they are ready when they are wanted. */
export const loadPictures = (scenes: readonly PictureId[]): Promise<unknown> => Promise.allSettled(scenes.map((scene) => fetchPair(scene, shapeNow())));

export const loadFilm = (): Promise<unknown> => Promise.allSettled([fetchVoices("film"), loadPictures(FILM_SCENES), fetchSound("story"), fetchSound("crowd")]);

const VERTEX = "attribute vec2 at; varying vec2 uv; void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }";
// Each picture comes with a map of how near everything is. Near things slide further than far ones, so the still picture has depth.
const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform sampler2D picture, depth;
uniform vec2 cover, slide;
uniform float zoom, light;
void main() {
  vec2 at = (uv - 0.5) * cover / zoom + 0.5;
  vec2 hit = at;
  for (int i = 0; i <= 28; i++) {
    float layer = 1.0 - float(i) / 28.0;
    hit = at + slide * (layer - 0.4);
    if (texture2D(depth, hit).r >= layer) break;
  }
  vec3 colour = texture2D(picture, hit).rgb;
  float edge = smoothstep(1.15, 0.35, length((uv - 0.5) * vec2(1.25, 1.1)));
  gl_FragColor = vec4(colour * light * mix(0.55, 1.0, edge), 1.0);
}`;

/** Draws one picture from anywhere along the camera's move, or returns null if this browser cannot. */
function projector(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "at"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
  const place = (name: string) => gl.getUniformLocation(program, name);
  const [cover, slide, zoom, light] = ["cover", "slide", "zoom", "light"].map(place);
  gl.uniform1i(place("depth"), 1);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const unit of [0, 1]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  let aspect = 1;
  return {
    /** Browsers only allow a few of these at once, and would take the museum's away for a new one. */
    close: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
    load(pair: Pair) {
      pair.forEach((image, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      });
      aspect = pair[0].naturalWidth / pair[0].naturalHeight;
    },
    draw(move: Move, part: number, brightness: number) {
      const sharp = Math.min(devicePixelRatio, 1.75);
      const [w, h] = [Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp)];
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      gl.viewport(0, 0, w, h);
      const shape = w / h / aspect;
      const between = ([a, b]: readonly [number, number]) => a + (b - a) * part;
      // A little closer than the edges of the picture, so that the slide never shows them.
      gl.uniform1f(zoom!, between(move.zoom) * 1.05);
      gl.uniform2f(cover!, Math.min(1, shape), Math.min(1, 1 / shape));
      gl.uniform2f(slide!, between([move.from[0], move.to[0]]) * 0.028 * Math.min(1, 1 / aspect + 0.25), between([move.from[1], move.to[1]]) * 0.028);
      gl.uniform1f(light!, brightness);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

const wait = (time: number) => new Promise<void>((done) => setTimeout(done, time));
/** Long enough to read a line without the sound. */
const reading = (text: string) => 1200 + text.split(" ").length * 300;
const FADE = 550;

const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One picture that the camera drifts through. `shown` is called when it is on the screen, or when it could not be loaded. */
export function Picture({ scene, time, shown }: { scene: PictureId; time: number; shown?: () => void }) {
  const [plain, setPlain] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const tools = useRef<ReturnType<typeof projector>>(null);
  const tell = useRef(shown);
  tell.current = shown;
  useEffect(() => {
    let gone = false;
    let frame = 0;
    const calm = isCalm();
    tools.current ??= projector(canvas.current!);
    void (async () => {
      const pair = await fetchPair(scene, shapeNow()).catch(() => null);
      if (gone) return;
      const move = MOVES[scene];
      if (pair && tools.current) {
        tools.current.load(pair);
        const from = performance.now();
        const show = (now: number) => {
          const passed = Math.max(0, now - from);
          const part = Math.min(1, passed / time);
          tools.current?.draw(move, calm ? 0.5 : part * part * (3 - 2 * part) * 0.4 + part * 0.6, Math.min(1, passed / FADE));
          if (!calm || passed < FADE) frame = requestAnimationFrame(show);
        };
        frame = requestAnimationFrame(show);
      } else setPlain(pair ? pair[0].src : "");
      if (move.sound) effect(move.sound);
      tell.current?.();
    })();
    // If the browser takes the drawing away, the plain picture still tells the story.
    const lost = () => {
      if (gone) return;
      tools.current = null;
      void fetchPair(scene, shapeNow()).then(([picture]) => !gone && setPlain(picture.src), () => {});
    };
    const box = canvas.current!;
    box.addEventListener("webglcontextlost", lost);
    // A still picture is drawn again when the window changes its size.
    const redraw = () => calm && tools.current?.draw(MOVES[scene], 0.5, 1);
    addEventListener("resize", redraw);
    return () => {
      gone = true;
      quiet();
      cancelAnimationFrame(frame);
      removeEventListener("resize", redraw);
      box.removeEventListener("webglcontextlost", lost);
    };
  }, [scene]);
  // After the one above, so that closing it is not mistaken for losing it.
  useEffect(() => () => tools.current?.close(), []);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" />
      {plain && <img src={plain} alt="" />}
    </>
  );
}

const PAPER = ["#e9bd5c", "#f5ebd2", "#b23a2c", "#1f6a63", "#f6d98a"];

/** Gold and coloured paper that falls over the picture. */
function Confetti() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const box = canvas.current!;
    const pen = box.getContext("2d");
    if (!pen) return;
    const bits = Array.from({ length: 150 }, (_, i) => ({ x: Math.random(), y: -Math.random() * 1.2, fall: 0.09 + Math.random() * 0.1, sway: 0.01 + Math.random() * 0.03, turn: 1.5 + Math.random() * 4, size: 5 + Math.random() * 7, start: Math.random() * 6, colour: PAPER[i % PAPER.length]! }));
    const from = performance.now();
    let frame = 0;
    const show = (now: number) => {
      const time = (now - from) / 1000;
      const sharp = Math.min(devicePixelRatio, 2);
      const [w, h] = [box.clientWidth, box.clientHeight];
      Object.assign(box, { width: w * sharp, height: h * sharp });
      pen.scale(sharp, sharp);
      for (const bit of bits) {
        const y = bit.y + bit.fall * time;
        if (y > 1.05) continue;
        const angle = bit.start + bit.turn * time;
        pen.save();
        pen.translate((bit.x + Math.sin(bit.start + time) * bit.sway) * w, y * h);
        pen.rotate(Math.sin(angle * 0.6) * 1.2);
        // A piece of paper looks thinner and darker as it turns over.
        pen.scale(1, 0.2 + 0.8 * Math.abs(Math.cos(angle)));
        pen.globalAlpha = 0.65 + 0.35 * Math.abs(Math.cos(angle));
        pen.fillStyle = bit.colour;
        pen.fillRect(-bit.size / 2, -bit.size * 0.35, bit.size, bit.size * 0.7);
        pen.restore();
      }
      frame = requestAnimationFrame(show);
    };
    frame = requestAnimationFrame(show);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvas} className="confetti" aria-hidden="true" />;
}

export interface Frame {
  picture: PictureId;
  /** The line that Rae says over it. */
  line: string;
  text?: string;
  confetti?: boolean;
}

interface ReelProps {
  name: string;
  frames: Frame[];
  /** The button on the last picture. */
  end: string;
  done: () => void;
  skip: () => void;
}

/** Pictures one after another, each with a line from Rae. */
export function Reel({ name, frames, end, done, skip }: ReelProps) {
  const [step, setStep] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const frame = frames[step]!;
  const text = frame.text ?? LINES[frame.line]!.text;
  const last = step === frames.length - 1;
  const go = () => (last ? done() : setStep(step + 1));
  const forward = useRef(go);
  forward.current = go;
  const turn = useRef(0);

  useEffect(() => {
    next.current?.focus({ preventScroll: true });
    void loadPictures(frames.map(({ picture }) => picture));
  }, []);
  useEffect(
    () => () => {
      turn.current++;
      hush();
    },
    [step],
  );

  const speak = async () => {
    const mine = ++turn.current;
    if (frame.picture === "visitor") effect("door");
    await wait(500);
    if (mine !== turn.current) return;
    // Rae is talking about tomorrow, and for a moment the empty stands are full.
    if (frame.picture === "ground") effect("crowd");
    await Promise.all([say({ who: "rae", id: frame.line }), wait(reading(text))]);
    await wait(700);
    // With less motion switched on, nothing changes until the player asks.
    if (mine === turn.current && !isCalm()) forward.current();
  };

  return (
    <section className="film" aria-label={name} onKeyDown={(event) => event.key === "Escape" && skip()}>
      <Picture scene={frame.picture} time={reading(text) + 2500} shown={() => void speak()} />
      {frame.confetti && !isCalm() && <Confetti />}
      <div className="caption">
        <p className="intro" aria-live="polite" key={step}><Words id={frame.line} text={text} /></p>
        <div className="row">
          <ol className="dots" aria-label={`Picture ${step + 1} of ${frames.length}`}>
            {frames.map(({ line }, i) => <li key={line} className={i <= step ? "on" : ""} />)}
          </ol>
          <button className="skip-film" onClick={skip}>Skip</button>
          <button ref={next} className="main-button" onClick={go}>{last ? end : "Next"}</button>
        </div>
      </div>
    </section>
  );
}

const OPENING: Frame[] = FILM_SCENES.map((picture) => ({ picture, line: `film-${picture}` }));

/** `done` gets the line that Rae opens the museum with, which is shorter for a player who saw everything. */
export function Film({ done }: { done: (line: string) => void }) {
  return <Reel name="How it began" frames={OPENING} end="Enter the museum" done={() => done("film-end")} skip={() => done("intro")} />;
}
