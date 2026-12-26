// Where everything stands in the museum. The room itself was modelled in art/characters/room.py,
// so a piece of furniture moved there has to move here too.
import type { PlaceId } from "./plot";
import type { Floor, Spot } from "./walk";

type Point = readonly [x: number, y: number, z: number];

export interface Place {
  /** Where the marker floats. */
  marker: Point;
  /** Where Rae stands, and what Rae looks at. */
  stand: Spot;
  look: Point;
  /** The camera's place and aim for the close-up. */
  camera: Point;
  aim: Point;
}

export const START: Spot = { x: -1.5, z: 1.45 };

/** Where the curator waits, and which way he faces (0 is towards the viewer). */
export const CURATOR: Spot & { heading: number } = { x: -0.72, z: -2.12, heading: 0.35 };

export const PLACES: Record<PlaceId, Place> = {
  curator: { marker: [-0.72, 1.98, -2.12], stand: { x: 0.18, z: -1.62 }, look: [-0.72, 1.62, -2.12], camera: [-1.0, 1.72, 0.85], aim: [-0.3, 1.32, -1.9] },
  case: { marker: [0.3, 1.95, -0.55], stand: { x: 1.15, z: -0.2 }, look: [0.3, 1.1, -0.55], camera: [0.9, 1.95, 2.7], aim: [0.68, 1.3, -0.5] },
  prints: { marker: [2.75, 0.35, -0.12], stand: { x: 2.55, z: -0.95 }, look: [2.45, 0, 0.1], camera: [1.75, 2.15, 2.75], aim: [2.35, 0.6, -0.45] },
  book: { marker: [-3.95, 1.25, -1.1], stand: { x: -2.72, z: -0.85 }, look: [-3.95, 0.8, -1.15], camera: [-3.15, 2.1, 1.6], aim: [-3.28, 1.2, -1] },
  balls: { marker: [-2.55, 1.45, -2.3], stand: { x: -1.75, z: -1.55 }, look: [-2.6, 1, -2.36], camera: [-1.9, 1.85, 1], aim: [-2.2, 1.3, -2.2] },
  board: { marker: [2.35, 2.1, -2.6], stand: { x: 1.15, z: -1.95 }, look: [2.35, 1.9, -2.75], camera: [2.05, 1.95, 0.75], aim: [2.05, 1.95, -2.75] },
  door: { marker: [5, 1.75, -0.55], stand: { x: 4.05, z: -0.45 }, look: [5.2, 1.5, -0.55], camera: [2.7, 1.9, 1.9], aim: [4.75, 1.45, -0.6] },
};

export const FLOOR: Floor = {
  minX: -5.15,
  maxX: 5.15,
  minZ: -2.75,
  maxZ: 3.1,
  blocks: [
    [0.3, -0.55, 0.4, 0.4], // the case
    [-0.72, -2.12, 0.24, 0.2], // the curator
    [-3.95, -1.15, 0.8, 0.42], // the desk
    [-3.95, -1.9, 0.27, 0.27], // its chair
    [-2.55, -2.36, 0.95, 0.3], // the glass cabinet
    [3.1, 1.75, 0.75, 0.25], // the bench
    [4.45, -2.25, 0.34, 0.18], // the stumps
    [-1.05, -0.58, 0.14, 1.24], // the rope that is still up
    [-0.65, 0.62, 0.36, 0.08],
    [1.95, 0.83, 0.5, 0.2], // the post that was knocked over
  ],
};
