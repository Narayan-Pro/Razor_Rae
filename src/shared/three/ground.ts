// The cricket ground: grass, pitch, crowd, glowing boards, roof and floodlights, by night or by day.
// One unit is one metre. The striker's stumps are at the middle, and the bowler comes from +z.
import * as THREE from "three";
import clayPhoto from "./files/clay.jpg";
import grassBumps from "./files/grass-bumps.jpg";
import grassPhoto from "./files/grass.jpg";
import { between, paint, write } from "./tools";

const HASH = "float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }";
const PLAIN = "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";

/** A band around the ground. "outline" is distance from the middle and height, from front to back. */
function ring(outline: [number, number][], look: THREE.Material) {
  const points = outline.map(([far, high]) => new THREE.Vector2(far, high));
  return new THREE.Mesh(new THREE.LatheGeometry(points, 128), look);
}

/** One tier of people. They are drawn by the graphics chip, so a full house costs very little. */
function crowd(seats: number, rows: number, shared: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...shared, seats: { value: new THREE.Vector2(seats, rows) } },
    vertexShader: PLAIN,
    fragmentShader: `varying vec2 v; uniform vec2 seats; uniform float time, joy, day; ${HASH}
      vec3 shirt(float r) {
        if (r < .3) return vec3(.05, .2, .62);
        if (r < .5) return vec3(.9, .55, .08);
        if (r < .72) return vec3(.75, .78, .85);
        if (r < .84) return vec3(.62, .07, .08);
        return vec3(.05, .07, .13);
      }
      void main() {
        vec2 g = v * seats;
        vec2 id = floor(g);
        float r = hash(id), s = hash(id + 17.3);
        vec2 f = fract(g) - .5;
        f.y -= joy * abs(sin(time * 7. + r * 6.3)) * .3;
        f.x += (s - .5) * .25;
        f.y += (r - .5) * .22;
        // A little out of focus, like the crowd behind a player in a photo.
        float soft = max(fwidth(g.x), fwidth(g.y)) * 1.5 + .1;
        float head = smoothstep(.2 + soft, .2 - soft * .5, length((f - vec2(0., .2)) * vec2(1., .9)));
        float body = smoothstep(.42 + soft, .38 - soft * .5, length((f + vec2(0., .32)) * vec2(1., .8)));
        vec3 seat = vec3(.015, .03, .08);
        vec3 person = mix(shirt(s) * (.6 + r * .5), mix(vec3(.5, .3, .19), vec3(.16, .08, .05), s), head);
        vec3 c = mix(seat, person, max(head, body) * step(.1, r));
        c = mix(c, vec3(.16, .16, .22), smoothstep(.5, 1.4, soft));
        float gap = abs(fract(v.x * 48.) - .5);
        c = mix(vec3(.05, .06, .09), c, smoothstep(.012, .02, gap));
        c *= mix(mix(.5, .16, v.y) * (.55 + .45 * hash(floor(g / vec2(9., 4.)))), 1.15, day) * (1. + joy * .5);
        // Phones held up, and cameras going off.
        float torch = step(.985, hash(id + 3.1)) * head;
        c += vec3(.75, .86, 1.) * torch * (1. - day) * (.9 + .5 * sin(time * 1.5 + r * 40.));
        float flash = step(.9994 - joy * .006, hash(id + floor(time * 4. + r * 7.)));
        c += vec3(.9, .95, 1.) * flash * head * 5. * (1. - day);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
}

/** The words that run around the boundary. */
function boardWords() {
  return paint(2048, 64, (c) => {
    const parts: [string, string, string][] = [
      ["RAZOR RAE", "#0b2f8a", "#ffffff"], ["HOW WELL DO YOU KNOW YOUR CRICKET?", "#8a1020", "#ffe9b0"],
      ["SIX", "#c77a00", "#ffffff"], ["RAZOR RAE", "#06502f", "#ffffff"],
    ];
    const widths = [430, 900, 288, 430];
    let x = 0;
    parts.forEach(([text, back, ink], i) => {
      c.fillStyle = back;
      c.fillRect(x, 0, widths[i]!, 64);
      write(c, { text, x: x + widths[i]! / 2, y: 33, size: 54, room: widths[i]! - 40, colour: ink, align: "center" });
      x += widths[i]!;
    });
  });
}

function sky(shared: Record<string, THREE.IUniform>) {
  const look = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: shared,
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform float day; ${HASH}
      void main() {
        vec3 n = normalize(d);
        float up = max(0., n.y);
        vec3 night = mix(vec3(.022, .05, .13), vec3(.002, .004, .016), smoothstep(0., .5, up));
        vec2 cell = floor(vec2(atan(n.x, n.z) * 160., n.y * 200.));
        night += step(.997, hash(cell)) * hash(cell + 5.) * .5 * smoothstep(.2, .5, up);
        vec3 light = mix(vec3(.62, .8, .95), vec3(.13, .38, .78), smoothstep(0., .6, up));
        gl_FragColor = vec4(mix(night, light, day), 1.);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), look);
  dome.renderOrder = -10;
  return dome;
}

/** Banks of floodlights above the roof, each with a soft halo and a faint beam. Angles are from straight ahead. */
const BANKS = [-66, -39, -17, 17, 39, 66];

function floodlights(shared: Record<string, THREE.IUniform>) {
  const all = new THREE.Group();
  const lamp = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const steel = new THREE.MeshStandardMaterial({ color: "#10151f", roughness: 0.7, metalness: 0.4 });
  const light = (fragment: string) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: shared, vertexShader: PLAIN,
    fragmentShader: `varying vec2 v; uniform float day, joy; void main() { float a; ${fragment} a *= 1. - day; gl_FragColor = vec4(vec3(.72, .84, 1.) * a, a); }`,
  });
  const halo = light("float d = length(v - .5) * 2.; a = pow(max(0., 1. - d), 3.4) * (.5 + joy * .25);");
  const beam = light("float d = abs(v.x - .5) * 2. / mix(1., .12, v.y); a = pow(max(0., 1. - d), 1.6) * pow(v.y, 2.6) * (.085 + joy * .06);");
  const lamps = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 20), lamp, BANKS.length * 18);
  const place = new THREE.Object3D();
  BANKS.forEach((angle, bank) => {
    const mast = new THREE.Group();
    const turn = THREE.MathUtils.degToRad(angle);
    mast.position.set(Math.sin(turn) * 99, 30.5, -Math.cos(turn) * 99);
    mast.lookAt(0, 6, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.4, 0.5), steel);
    back.position.z = -0.4;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(46, 40), halo);
    glow.position.z = 0.6;
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(56, 74), beam);
    ray.position.set(0, -34, 9);
    ray.rotation.x = -0.24;
    ray.rotation.z = turn * 0.32;
    mast.add(back, glow, ray);
    all.add(mast);
    mast.updateMatrixWorld();
    for (let i = 0; i < 18; i++) {
      place.position.set(((i % 6) - 2.5) * 1.66, (Math.floor(i / 6) - 1) * 1.66, 0);
      place.updateMatrix();
      lamps.setMatrixAt(bank * 18 + i, place.matrix.premultiply(mast.matrixWorld));
    }
  });
  lamps.frustumCulled = false;
  all.add(lamps);
  return { all, lamp };
}

/** Specks of dust and dew that catch the light. */
function dust(shared: Record<string, THREE.IUniform>) {
  const count = 170;
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 ? (i % 3 === 1 ? between(0.1, 5) : between(-9, 5)) : between(-6, 6))), 3));
  const look = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared,
    vertexShader: `uniform float time; varying float a;
      void main() {
        vec3 p = position;
        p.x += sin(time * .2 + position.y * 5.) * .5;
        p.y = mod(position.y + time * .06, 5.);
        a = (.5 + .5 * sin(time * .9 + position.x * 20.)) * smoothstep(0., .5, p.y);
        vec4 m = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = min(9., 26. / -m.z);
        gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: `varying float a; uniform float day;
      void main() { float d = pow(max(0., 1. - length(gl_PointCoord - .5) * 2.), 2.); gl_FragColor = vec4(vec3(1., .9, .7) * d * a * .55 * (1. - day * .7), 1.); }`,
  });
  const points = new THREE.Points(shape, look);
  points.frustumCulled = false;
  return points;
}

export async function makeGround(loader: THREE.TextureLoader) {
  const [grass, bumps, clay] = await Promise.all([grassPhoto, grassBumps, clayPhoto].map((url) => loader.loadAsync(url)));
  for (const picture of [grass!, bumps!, clay!]) {
    picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
    picture.anisotropy = 8;
  }
  clay!.colorSpace = THREE.SRGBColorSpace;
  const all = new THREE.Group();
  const shared = { time: { value: 0 }, joy: { value: 0 }, day: { value: 0 } };

  // The grass photo only gives the texture. The green and the mown stripes are added here.
  const lawn = new THREE.MeshStandardMaterial({ map: grass!, normalMap: bumps!, roughness: 0.95, normalScale: new THREE.Vector2(0.9, 0.9) });
  lawn.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 spot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nspot = position.xy;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 spot;").replace(
      "#include <map_fragment>",
      `float blades = texture2D(map, vMapUv).r * .6 + texture2D(map, vMapUv * .13 + .3).r * .4;
       float edge = fwidth(spot.x) * .7 + .06;
       float stripe = smoothstep(-edge, edge, sin(spot.x * .785 + .785) * .64);
       float across = smoothstep(-.1, .1, sin(spot.y * .42));
       vec3 green = mix(vec3(.02, .115, .02), vec3(.05, .2, .03), stripe * .75 + across * .25);
       diffuseColor.rgb = green * (.35 + blades * 1.35);`,
    );
  };
  const field = new THREE.CircleGeometry(74, 96);
  const spread = field.attributes.uv as THREE.BufferAttribute, spots = field.attributes.position!;
  for (let i = 0; i < spread.count; i++) spread.setXY(i, spots.getX(i) / 2.2, spots.getY(i) / 2.2);
  const outfield = new THREE.Mesh(field, lawn);
  outfield.rotation.x = -Math.PI / 2;
  outfield.receiveShadow = true;

  // The pitch, with soft worn edges and painted lines.
  const worn = paint(256, 1024, (c) => {
    for (let i = 0; i <= 20; i++) {
      c.fillStyle = `rgb(${[i, i, i].map((part) => part * 12.75)})`;
      c.fillRect(i, i, 256 - i * 2, 1024 - i * 2);
    }
  });
  worn.colorSpace = THREE.NoColorSpace;
  const strip = new THREE.PlaneGeometry(3.4, 24);
  const stripLook = new THREE.MeshStandardMaterial({ map: clay!, color: "#e8d2ab", alphaMap: worn, transparent: true, roughness: 0.9 });
  clay!.repeat.set(1.2, 8);
  const pitch = new THREE.Mesh(strip, stripLook);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(0, 0.006, 10);
  pitch.receiveShadow = true;
  const chalk = new THREE.MeshStandardMaterial({ color: "#c9cac4", roughness: 1, transparent: true, opacity: 0.85 });
  for (const [x, z, wide, long] of [[0, 1.22, 3.1, 0.05], [0, 0, 2.64, 0.05], [-1.32, 0.35, 0.05, 1.9], [1.32, 0.35, 0.05, 1.9]] as const) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(wide, long), chalk);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.012, z);
    line.receiveShadow = true;
    all.add(line);
  }

  const words = boardWords();
  words.wrapS = THREE.RepeatWrapping;
  words.repeat.set(-9, 1);
  const boards = new THREE.MeshBasicMaterial({ map: words, side: THREE.DoubleSide });
  const strips = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: shared, vertexShader: PLAIN,
    fragmentShader: `varying vec2 v; uniform float time, joy, day;
      void main() {
        float run = fract(v.x * 14. + time * (.12 + joy * .4));
        vec3 c = mix(vec3(.08, .35, 1.), vec3(1., .55, .08), smoothstep(.45, .5, run) * smoothstep(1., .95, run));
        gl_FragColor = vec4(c * (.75 + joy) * mix(1., .55, day), 1.);
      }`,
  });
  const concrete = new THREE.MeshStandardMaterial({ color: "#1b2332", roughness: 0.9, side: THREE.DoubleSide });
  const cloth = new THREE.MeshStandardMaterial({ color: "#c9d3e2", roughness: 0.8, side: THREE.DoubleSide });
  const rope = new THREE.Mesh(new THREE.TorusGeometry(64, 0.12, 8, 160), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }));
  rope.rotation.x = Math.PI / 2;
  rope.position.y = 0.1;
  const { all: lights, lamp } = floodlights(shared);

  all.add(
    sky(shared), outfield, pitch, rope,
    ring([[67, 0], [67, 1.1]], boards),
    ring([[68.5, 0], [68.5, 1.9]], concrete),
    ring([[69, 1.8], [84, 9.5]], crowd(760, 17, shared)),
    ring([[83, 9.5], [83, 10.5]], strips),
    ring([[83.5, 10.6], [97, 20.5]], crowd(860, 18, shared)),
    ring([[97, 20], [99, 26]], concrete),
    ring([[86, 25.2], [100, 27.6]], cloth),
    ring([[86, 24.7], [86, 25.3]], strips),
    lights, dust(shared),
  );

  const fill = new THREE.HemisphereLight("#8fb0e8", "#1d3a1c", 0.22);
  const key = new THREE.DirectionalLight("#fff2d8", 2.6);
  const second = new THREE.DirectionalLight("#cfe0ff", 1.5);
  const rim = new THREE.DirectionalLight("#dbe8ff", 1.6);
  key.position.set(-5, 7, 5);
  second.position.set(6, 6.5, 4);
  rim.position.set(1.5, 5, -8);
  // Two lights throw shadows, like the crossed shadows of a night match.
  for (const light of [key, second]) {
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
    light.shadow.radius = 4;
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.01;
  }
  all.add(fill, key, second, rim);

  return {
    all,
    /** How excited the crowd is, from 0 to 1. The lights and boards follow. */
    joy: 0,
    setDay(day: boolean) {
      shared.day.value = day ? 1 : 0;
      fill.intensity = day ? 1.7 : 0.22;
      key.intensity = day ? 3.6 : 1.75;
      second.intensity = day ? 0.3 : 0.95;
      rim.intensity = day ? 0.5 : 1.6;
      concrete.color.set(day ? "#7d8797" : "#1b2332");
    },
    update(passed: number) {
      const day = shared.day.value;
      shared.time.value += passed;
      shared.joy.value = this.joy;
      words.offset.x += passed * (0.02 + this.joy * 0.06);
      boards.color.setScalar(day ? 0.95 : 1.25 + this.joy * 0.6);
      lamp.color.set("#eaf2ff").multiplyScalar(day ? 0.8 : 4.2 + this.joy * 1.6);
    },
  };
}

export type Ground = Awaited<ReturnType<typeof makeGround>>;
