// Solid 3D words. The letter shapes are Barlow Condensed ExtraBold, the font the site uses.
import * as THREE from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import shapes from "./files/letters.json";

const font = new FontLoader().parse(shapes as unknown as Parameters<FontLoader["parse"]>[0]);
const advance = shapes.glyphs as Record<string, { ha: number }>;
/** The height of a capital letter, when the size is 1. */
export const CAPITAL = 0.7;

/** Moves the shine on every word. In seconds. */
export const shine = { value: 0 };

/** The faces of letters are one material, and their edges another. */
export type Finish = [face: THREE.Material, edge: THREE.Material];

export function widthOf(text: string, size: number): number {
  return [...text].reduce((sum, letter) => sum + (advance[letter]!.ha / shapes.resolution) * size, 0);
}

/** One group per letter, centred, so each letter can move on its own. The baseline is at 0. */
export function solidWord(text: string, size: number, depth: number, finish: Finish): THREE.Group {
  const word = new THREE.Group();
  let x = -widthOf(text, size) / 2;
  for (const letter of text) {
    const width = widthOf(letter, size);
    const holder = new THREE.Group();
    holder.position.x = x + width / 2;
    x += width;
    if (letter !== " ") {
      const shape = new TextGeometry(letter, {
        font, size, depth, curveSegments: 8, bevelEnabled: true, bevelThickness: size * 0.03, bevelSize: size * 0.018, bevelSegments: 3,
      });
      shape.translate(-width / 2, 0, -depth / 2);
      const mesh = new THREE.Mesh(shape, finish);
      mesh.castShadow = true;
      holder.add(mesh);
    }
    word.add(holder);
  }
  return word;
}

/**
 * Polished metal faces with edges that glow. The faces are flat, so on their own they would be one plain colour.
 * They get a sky-and-ground reflection, dark in the middle, and a shine that runs across every few seconds.
 */
export function glowing(face: string, edge: string, power = 1.7, high = CAPITAL): Finish {
  const metal = new THREE.MeshPhysicalMaterial({ color: face, metalness: 0.7, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  metal.onBeforeCompile = (shader) => {
    shader.uniforms.time = shine;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 spot; varying float across;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nspot = position; across = (modelMatrix * vec4(position, 1.)).x;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 spot; varying float across; uniform float time;")
      .replace("#include <emissivemap_fragment>", `float up = clamp(spot.y / ${high.toFixed(3)}, 0., 1.);
        float bright = mix(mix(.5, .1, smoothstep(0., .46, up)), mix(.42, .95, smoothstep(.5, 1., up)), smoothstep(.46, .5, up));
        float run = fract(time * .16) * 16. - 7. - (across + spot.y * .5) * 1.1;
        float gleam = exp(-run * run * 7.);
        diffuseColor.rgb *= .25 + bright * .5;
        totalEmissiveRadiance += diffuse * bright * .72 + (diffuse * .6 + .4) * gleam * 1.1;`);
  };
  return [
    metal,
    new THREE.MeshStandardMaterial({ color: "#1a0f02", emissive: edge, emissiveIntensity: power, metalness: 0.5, roughness: 0.4 }),
  ];
}
