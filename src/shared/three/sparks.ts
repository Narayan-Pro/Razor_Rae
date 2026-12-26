// Sparks, the ball's trail and the ring of light that spreads from a hit. All of them add light.
import * as THREE from "three";
import { between } from "./tools";

function glowDots(count: number) {
  const shape = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const colour = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const size = new THREE.BufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute("position", at).setAttribute("color", colour).setAttribute("size", size);
  const look = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { scale: { value: 1000 } },
    vertexShader: `attribute float size; varying vec3 c; uniform float scale;
      void main() {
        c = color;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        gl_PointSize = min(160., size * scale / -p.z);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying vec3 c;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        float a = pow(max(0., 1. - d), 2.2);
        gl_FragColor = vec4(c * a, a);
      }`,
  });
  const dots = new THREE.Points(shape, look);
  dots.frustumCulled = false;
  dots.renderOrder = 5;
  return { dots, at, colour, size, scale: look.uniforms.scale as { value: number } };
}

interface Spark { at: THREE.Vector3; speed: THREE.Vector3; age: number; life: number; size: number; colour: THREE.Color }

const POOL = 220;

export class Sparks {
  private readonly parts = glowDots(POOL);
  readonly mesh = this.parts.dots;
  private readonly list: Spark[] = Array.from({ length: POOL }, () => ({
    at: new THREE.Vector3(), speed: new THREE.Vector3(), age: 1, life: 1, size: 0, colour: new THREE.Color(),
  }));
  private next = 0;

  /** "scale" is how many canvas dots one metre covers at a distance of one metre. */
  set scale(value: number) {
    this.parts.scale.value = value;
  }

  burst(from: THREE.Vector3, colours: string[], count: number, power: number) {
    for (let i = 0; i < count; i++) {
      const spark = this.list[this.next++ % POOL]!;
      spark.at.copy(from);
      spark.speed.randomDirection().multiplyScalar(power * between(0.25, 1));
      spark.speed.y = Math.abs(spark.speed.y) * 1.1;
      spark.age = 0;
      spark.life = between(0.35, 1);
      spark.size = between(0.03, 0.09) * Math.sqrt(power / 3);
      spark.colour.set(colours[i % colours.length]!).multiplyScalar(between(1.6, 4));
    }
  }

  clear() {
    for (const spark of this.list) spark.age = spark.life;
  }

  update(passed: number) {
    const { at, colour, size } = this.parts;
    let alive = false;
    this.list.forEach((spark, i) => {
      spark.age += passed;
      const left = Math.max(0, 1 - spark.age / spark.life);
      if (left > 0) alive = true;
      spark.speed.y -= passed * 5;
      spark.speed.multiplyScalar(1 - passed * 1.6);
      spark.at.addScaledVector(spark.speed, passed);
      at.setXYZ(i, spark.at.x, spark.at.y, spark.at.z);
      colour.setXYZ(i, spark.colour.r * left, spark.colour.g * left, spark.colour.b * left);
      size.setX(i, left > 0 ? spark.size : 0);
    });
    this.mesh.visible = alive;
    at.needsUpdate = colour.needsUpdate = size.needsUpdate = true;
  }
}

const TRAIL = 36;

/** A streak of light behind the ball. */
export class Trail {
  private readonly parts = glowDots(TRAIL);
  readonly mesh = this.parts.dots;
  private readonly places: { at: THREE.Vector3; age: number }[] = Array.from({ length: TRAIL }, () => ({ at: new THREE.Vector3(), age: 9 }));
  private readonly last = new THREE.Vector3();
  private readonly tint = new THREE.Color("#ff9a3c");
  private next = 0;
  private running = false;

  set scale(value: number) {
    this.parts.scale.value = value;
  }

  begin(from: THREE.Vector3, colour: string) {
    this.tint.set(colour);
    this.last.copy(from);
    this.running = true;
  }

  end() {
    this.running = false;
  }

  /** "size" is the ball's radius. */
  update(passed: number, ball: THREE.Vector3, size: number) {
    for (const place of this.places) place.age += passed * 3.2;
    if (this.running) {
      // Fill the gap since the last frame, so a fast ball leaves an unbroken streak.
      for (let i = 1; i <= 3; i++) {
        const place = this.places[this.next++ % TRAIL]!;
        place.at.lerpVectors(this.last, ball, i / 3);
        place.age = 0;
      }
      this.last.copy(ball);
    }
    const { at, colour, size: sizes } = this.parts;
    let alive = false;
    this.places.forEach((place, i) => {
      const left = Math.max(0, 1 - place.age) ** 2;
      if (left > 0) alive = true;
      at.setXYZ(i, place.at.x, place.at.y, place.at.z);
      colour.setXYZ(i, this.tint.r * left, this.tint.g * left, this.tint.b * left);
      sizes.setX(i, left > 0 ? size * (1.2 + left * 2.2) : 0);
    });
    this.mesh.visible = alive;
    at.needsUpdate = colour.needsUpdate = sizes.needsUpdate = true;
  }
}

/** A flat ring of light. "k" goes from 0 to 1 as it spreads and fades. */
export function lightRing(colour: string) {
  const look = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { k: { value: 1 }, tint: { value: new THREE.Color(colour) } },
    vertexShader: "varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 v; uniform float k; uniform vec3 tint;
      void main() {
        float d = length(v) - k * .9;
        float a = smoothstep(.1, 0., abs(d)) * (1. - k) * (1. - k);
        gl_FragColor = vec4(tint * a * 3., a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), look);
  mesh.visible = false;
  return {
    mesh,
    set(k: number) {
      look.uniforms.k!.value = k;
      mesh.visible = k < 1;
    },
    tint(next: string) {
      look.uniforms.tint!.value.set(next);
    },
  };
}
