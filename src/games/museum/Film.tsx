// The opening of the story: six pictures that the camera drifts through while Rae talks.
import { useEffect, useRef, useState } from "react";
import { effect, fetchVoices, hush, say, type Effect } from "./audio";
import { FILM_SCENES, LINES, type FilmScene } from "./lines";
import { Words } from "./Speech";

const PICTURES = import.meta.glob<string>("./files/film/*.jpg", { eager: true, import: "default", query: "?url" });

interface Move {
  /** Where the camera slides from and to, in small shares of the picture's width and height. */
  from: readonly [x: number, y: number];
  to: readonly [x: number, y: number];
  /** How close it starts and ends. */
  zoom: readonly [from: number, to: number];
  sound?: Effect;
}

const MOVES: Record<FilmScene, Move> = {
  ground: { from: [0, -0.6], to: [0, 0.5], zoom: [1.0, 1.07], sound: "floodlights" },
  cup: { from: [-0.9, 0.1], to: [0.9, -0.1], zoom: [1.02, 1.1], sound: "shimmer" },
  rae: { from: [0.8, 0], to: [-0.6, 0], zoom: [1.0, 1.08] },
  visitor: { from: [-0.8, 0], to: [0.7, 0], zoom: [1.08, 1.0], sound: "footsteps" },
  empty: { from: [0.7, 0], to: [-0.7, 0.1], zoom: [1.0, 1.1], sound: "sting" },
  five: { from: [-0.9, 0], to: [0.9, 0], zoom: [1.1, 1.0], sound: "sting" },
};

type Shape = "wide" | "tall";
const shapeNow = (): Shape => (innerWidth / innerHeight < 0.8 ? "tall" : "wide");

type Pair = [picture: HTMLImageElement, depth: HTMLImageElement];
const pairs = new Map<string, Promise<Pair>>();

function fetchPair(scene: FilmScene, shape: Shape): Promise<Pair> {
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

/** Starts to download the pictures and the voice, so that the opening does not have to wait. */
export function loadFilm() {
  void fetchVoices("film").catch(() => {});
  for (const scene of FILM_SCENES) fetchPair(scene, shapeNow()).catch(() => {});
}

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

/** `done` gets the line that Rae opens the museum with, which is shorter for a player who saw everything. */
export function Film({ done }: { done: (line: string) => void }) {
  const [step, setStep] = useState(0);
  const [plain, setPlain] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const tools = useRef<ReturnType<typeof projector>>(null);
  const finish = useRef(done);
  finish.current = done;
  const scene = FILM_SCENES[step]!;
  const last = step === FILM_SCENES.length - 1;
  const go = () => (last ? finish.current("film-end") : setStep(step + 1));
  const forward = useRef(go);
  forward.current = go;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    tools.current ??= projector(canvas.current!);
    next.current?.focus({ preventScroll: true });
    loadFilm();
  }, []);

  useEffect(() => {
    let gone = false;
    let frame = 0;
    const id = `film-${scene}`;
    const { text } = LINES[id]!;
    void (async () => {
      const pair = await fetchPair(scene, shapeNow()).catch(() => null);
      if (gone) return;
      const move = MOVES[scene];
      if (pair && tools.current) {
        tools.current.load(pair);
        const from = performance.now();
        const show = (now: number) => {
          const time = Math.max(0, now - from);
          const part = Math.min(1, time / (reading(text) + 2500));
          tools.current?.draw(move, calm ? 0.5 : part * part * (3 - 2 * part) * 0.4 + part * 0.6, Math.min(1, time / FADE));
          if (!calm || time < FADE) frame = requestAnimationFrame(show);
        };
        frame = requestAnimationFrame(show);
      } else setPlain(pair ? pair[0].src : "");
      if (move.sound) effect(move.sound);
      if (scene === "visitor") effect("door");
      await wait(500);
      if (gone) return;
      await Promise.all([say({ who: "rae", id }), wait(reading(text))]);
      await wait(700);
      // With less motion switched on, nothing changes until the player asks.
      if (!gone && !calm) forward.current();
    })();
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      hush();
    };
  }, [scene, calm]);

  return (
    <section className="film" aria-label="How it began" onKeyDown={(event) => event.key === "Escape" && done("intro")}>
      <canvas ref={canvas} aria-hidden="true" />
      {plain && <img src={plain} alt="" />}
      <div className="caption">
        <p className="intro" aria-live="polite" key={scene}><Words id={`film-${scene}`} text={LINES[`film-${scene}`]!.text} /></p>
        <div className="row">
          <ol className="dots" aria-label={`Picture ${step + 1} of ${FILM_SCENES.length}`}>
            {FILM_SCENES.map((name, i) => <li key={name} className={i <= step ? "on" : ""} />)}
          </ol>
          <button className="skip-film" onClick={() => done("intro")}>Skip</button>
          <button ref={next} className="main-button" onClick={go}>{last ? "Enter the museum" : "Next"}</button>
        </div>
      </div>
    </section>
  );
}
