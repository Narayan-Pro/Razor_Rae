// Small helpers for the 3D scene: timed movement, writing on surfaces and placing the camera.
import * as THREE from "three";

/** The size of the canvas, and how much of its top and bottom is covered by words and buttons. */
export interface Room { width: number; height: number; top: number; bottom: number }

/** True when the player's device asks for less movement. */
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export const between = (low: number, high: number) => low + Math.random() * (high - low);
export const slowDown = (k: number) => 1 - (1 - k) ** 3;
export const easeBoth = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

interface Move { at: number; seconds: number; step: (k: number) => void; then?: () => void }

/** Runs timed movements. Each step gets a number that goes from 0 to 1. */
export class Moves {
  private list: Move[] = [];

  add(seconds: number, step: (k: number) => void, { then, wait = 0 }: { then?: () => void; wait?: number } = {}) {
    this.list.push({ at: -wait, seconds, step, then });
  }

  clear() {
    this.list = [];
  }

  update(passed: number) {
    for (const move of [...this.list]) {
      move.at += passed;
      if (move.at < 0) continue;
      const k = Math.min(1, move.at / move.seconds);
      move.step(k);
      if (k === 1) {
        this.list = this.list.filter((other) => other !== move);
        move.then?.();
      }
    }
  }
}

/** Draws on a canvas and gives it back as a picture for a 3D surface. */
export function paint(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  return picture;
}

interface Line { text: string; x: number; y: number; size: number; room: number; colour: string; align?: CanvasTextAlign }

/** Writes one line, made smaller if it would not fit. */
export function write(c: CanvasRenderingContext2D, { text, x, y, size, room, colour, align = "left" }: Line) {
  const font = (px: number) => `700 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  c.fillStyle = colour;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.font = font(size);
  const width = c.measureText(text).width;
  if (width > room) c.font = font((size * room) / width);
  c.fillText(text, x, y + size * 0.04);
}

/** Where the camera must stand so an area of the given size fills the uncovered part of the canvas. */
export function standBack(camera: THREE.PerspectiveCamera, room: Room, width: number, height: number, centreY: number): THREE.Vector3 {
  const open = Math.max(1, room.height - room.top - room.bottom);
  const seen = Math.max((height * room.height) / open, (width * room.height) / room.width);
  const shift = ((room.top - room.bottom) / 2 / room.height) * seen;
  return new THREE.Vector3(0, centreY + shift, seen / 2 / Math.tan((camera.fov * Math.PI) / 360));
}
