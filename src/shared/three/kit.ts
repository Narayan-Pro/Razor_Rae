// The bat and the stumps.
import * as THREE from "three";
import { paint, write } from "./tools";

const BLADE = { wide: 0.112, long: 0.57, thick: 0.034 };

/** A willow bat. Its toe is at 0 and the handle points up. The face looks along +z. */
export function makeBat(wood: THREE.Texture): THREE.Group {
  const bat = new THREE.Group();
  const { wide, long, thick } = BLADE;
  const blade = new THREE.BoxGeometry(wide, long, thick, 14, 40, 6);
  const at = blade.attributes.position!;
  for (let i = 0; i < at.count; i++) {
    const across = at.getX(i) / (wide / 2), up = at.getY(i) / long + 0.5;
    let x = at.getX(i), y = at.getY(i), z = at.getZ(i);
    // Round toe, sloping shoulders, and a thick spine down the back.
    y += (1 - up) * across * across * 0.022;
    if (up > 0.88) x *= 1 - ((up - 0.88) / 0.12) ** 2 * 0.62;
    if (z < 0) z -= Math.max(0, 1 - Math.abs(across)) ** 1.3 * 0.03 * Math.max(0, Math.sin(Math.min(1, up * 1.15 + 0.12) * Math.PI)) ** 0.7;
    z *= 1 - Math.abs(across) ** 6 * 0.35;
    at.setXYZ(i, x, y, z);
  }
  blade.computeVertexNormals();
  const willow = new THREE.MeshPhysicalMaterial({ map: wood, color: "#f7dcaa", roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const body = new THREE.Mesh(blade, willow);
  body.position.y = long / 2;

  const label = paint(256, 768, (c) => {
    c.save();
    c.translate(128, 384);
    c.rotate(-Math.PI / 2);
    const fade = c.createLinearGradient(-340, 0, 340, 0);
    fade.addColorStop(0, "#d3121f");
    fade.addColorStop(1, "#ff8a00");
    c.fillStyle = fade;
    c.beginPath();
    c.moveTo(-340, -84);
    c.lineTo(300, -84);
    c.lineTo(345, 84);
    c.lineTo(-295, 84);
    c.fill();
    write(c, { text: "RAZOR RAE", x: 0, y: 4, size: 138, room: 560, colour: "#ffffff", align: "center" });
    c.restore();
  });
  const sticker = new THREE.Mesh(
    new THREE.PlaneGeometry(0.096, 0.288),
    new THREE.MeshPhysicalMaterial({ map: label, transparent: true, roughness: 0.3, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  sticker.position.set(0, 0.36, thick / 2 + 0.0012);

  const rubber = new THREE.MeshStandardMaterial({ color: "#14181f", roughness: 0.75 });
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.0165, 0.28, 6, 20), rubber);
  handle.position.y = long + 0.14;
  bat.add(body, sticker, handle);
  // The spiral of the grip.
  const turns = Array.from({ length: 260 }, (_, i) => {
    const angle = i * 0.42;
    return new THREE.Vector3(Math.cos(angle) * 0.017, long + 0.02 + (i / 260) * 0.26, Math.sin(angle) * 0.017);
  });
  bat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns), 520, 0.0022, 5), new THREE.MeshStandardMaterial({ color: "#e23a1e", roughness: 0.6 })));
  bat.traverse((part) => (part.castShadow = true));
  return bat;
}

const STUMP = { high: 0.72, round: 0.019, gap: 0.095 };

/** Three stumps and two bails. They light up red when the wicket is broken, like the ones used on television. */
export function makeStumps(wood: THREE.Texture) {
  const all = new THREE.Group();
  const timber = new THREE.MeshPhysicalMaterial({ map: wood, color: "#ffe2ae", roughness: 0.4, clearcoat: 0.5 });
  const led = new THREE.MeshStandardMaterial({ color: "#3a0d0a", emissive: "#ff2a12", emissiveIntensity: 0.35, roughness: 0.3 });
  const band = new THREE.MeshStandardMaterial({ color: "#13306b", roughness: 0.4 });
  const add = (parent: THREE.Object3D, shape: THREE.BufferGeometry, look: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(shape, look);
    mesh.position.y = y;
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const stumps = [-1, 0, 1].map((side) => {
    const stump = new THREE.Group();
    stump.position.x = side * STUMP.gap;
    add(stump, new THREE.CylinderGeometry(STUMP.round, STUMP.round, STUMP.high, 24), timber, STUMP.high / 2);
    add(stump, new THREE.CylinderGeometry(STUMP.round * 1.03, STUMP.round * 1.03, 0.13, 24), band, 0.46);
    add(stump, new THREE.CylinderGeometry(STUMP.round * 1.04, STUMP.round * 1.04, 0.028, 24), led, STUMP.high - 0.03);
    all.add(stump);
    return stump;
  });
  const bails = [-0.5, 0.5].map((side) => {
    const bail = new THREE.Group();
    bail.position.set(side * STUMP.gap, STUMP.high + 0.01, 0);
    const bar = add(bail, new THREE.CapsuleGeometry(0.0095, 0.066, 4, 12), led, 0);
    bar.rotation.z = Math.PI / 2;
    all.add(bail);
    return bail;
  });
  return { all, stumps, bails, led };
}
