// A cricket ball of radius 1: worn red leather, a raised seam and six rows of stitches.
import * as THREE from "three";

const STITCHES = 90;
const ROWS = [-0.092, -0.058, -0.024, 0.024, 0.058, 0.092];

function wornLeather(): THREE.CanvasTexture {
  const width = 1024, height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#7d0d12";
  c.fillRect(0, 0, width, height);
  for (let i = 0; i < 2600; i++) {
    c.globalAlpha = Math.random() * 0.12;
    c.fillStyle = Math.random() < 0.5 ? "#3c0508" : "#b3262a";
    c.beginPath();
    c.ellipse(Math.random() * width, Math.random() * height, 2 + Math.random() * 26, 1 + Math.random() * 7, Math.random() * 3, 0, 7);
    c.fill();
  }
  c.globalAlpha = 0.35;
  c.strokeStyle = "#e0b49a";
  c.lineWidth = 0.7;
  for (let i = 0; i < 110; i++) {
    const x = Math.random() * width, y = Math.random() * height;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (Math.random() - 0.5) * 26, y + (Math.random() - 0.5) * 9);
    c.stroke();
  }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}

/** "bumps" is the grain of real leather. */
export function leatherBall(bumps: THREE.Texture): THREE.Group {
  const ball = new THREE.Group();
  bumps.wrapS = bumps.wrapT = THREE.RepeatWrapping;
  bumps.repeat.set(5, 2.5);
  ball.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.MeshPhysicalMaterial({
        map: wornLeather(),
        normalMap: bumps,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.48,
        clearcoat: 0.45,
        clearcoatRoughness: 0.28,
      }),
    ),
    new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, 0.2, 90, 1, true), new THREE.MeshStandardMaterial({ color: "#8d1a1b", roughness: 0.6 })),
  );
  const thread = new THREE.InstancedMesh(
    new THREE.CapsuleGeometry(0.0085, 0.036, 2, 6),
    new THREE.MeshStandardMaterial({ color: "#d9cdb2", roughness: 0.85 }),
    STITCHES * ROWS.length,
  );
  const stitch = new THREE.Object3D();
  stitch.rotation.order = "YXZ";
  ROWS.forEach((y, row) => {
    for (let i = 0; i < STITCHES; i++) {
      const angle = ((i + (row === 1 || row === 4 ? 0.5 : 0)) / STITCHES) * Math.PI * 2;
      const radius = 1.018 - Math.abs(y) * 0.06;
      stitch.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      stitch.rotation.set(0, -angle, 0);
      stitch.rotateX(Math.PI / 2 + (y > 0 ? 0.22 : -0.22));
      stitch.updateMatrix();
      thread.setMatrixAt(row * STITCHES + i, stitch.matrix);
    }
  });
  ball.add(thread);
  return ball;
}
