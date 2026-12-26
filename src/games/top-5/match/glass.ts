// Pieces of broken glass, kept ready and thrown when a screen breaks.
import * as THREE from "three";
import { between } from "../../../shared/three/tools";

const PIECES = 130;
const SECONDS = 1.8;

export class BrokenGlass {
  readonly mesh: THREE.InstancedMesh;
  private readonly pieces = Array.from({ length: PIECES }, () => ({
    at: new THREE.Vector3(),
    speed: new THREE.Vector3(),
    turn: new THREE.Euler(),
    spin: new THREE.Vector3(),
    size: 0,
  }));
  private readonly holder = new THREE.Object3D();
  private age = 0;

  constructor() {
    const shape = new THREE.BufferGeometry();
    const corners = [-0.6, -0.4, 0.05, 0.55, -0.5, 0.05, 0.1, 0.65, 0.05, -0.6, -0.4, -0.05, 0.55, -0.5, -0.05, 0.1, 0.65, -0.05];
    shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array(corners), 3));
    shape.setIndex([0, 1, 2, 5, 4, 3, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0]);
    const sharp = shape.toNonIndexed();
    sharp.computeVertexNormals();
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#b8cbd6", roughness: 0.03, metalness: 0.35, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 2.6,
    });
    this.mesh = new THREE.InstancedMesh(sharp, glass, PIECES);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** Breaks a pane of the given size. */
  smash(centre: THREE.Vector3, width: number, height: number) {
    this.age = 0;
    this.mesh.visible = true;
    for (const piece of this.pieces) {
      const x = between(-width / 2, width / 2), y = between(-height / 2, height / 2), far = Math.hypot(x, y);
      piece.at.set(centre.x + x, centre.y + y, centre.z + 0.1);
      piece.speed.set(x * 2.4 + between(-0.8, 0.8), y * 2 + between(-0.4, 1.6), between(1.2, 4.6) / (0.6 + far));
      piece.turn.set(between(0, 6), between(0, 6), between(0, 6));
      piece.spin.set(between(-9, 9), between(-9, 9), between(-9, 9));
      piece.size = between(0.05, 0.2) * (0.5 + far * 0.7);
    }
  }

  update(passed: number) {
    if (!this.mesh.visible) return;
    this.age += passed;
    if (this.age > SECONDS) {
      this.mesh.visible = false;
      return;
    }
    this.pieces.forEach((piece, i) => {
      piece.speed.y -= passed * 7;
      piece.at.addScaledVector(piece.speed, passed);
      piece.turn.x += piece.spin.x * passed;
      piece.turn.y += piece.spin.y * passed;
      piece.turn.z += piece.spin.z * passed;
      this.holder.position.copy(piece.at);
      this.holder.rotation.copy(piece.turn);
      this.holder.scale.setScalar(piece.size);
      this.holder.updateMatrix();
      this.mesh.setMatrixAt(i, this.holder.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
