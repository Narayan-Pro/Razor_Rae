// Where everything stands. The museum was modelled in art/characters/room.py, the tunnel in tunnel.py,
// the dressing room in dressing.py, the press box in press.py, the owner's suite in suite.py and the records room in records.py beside it, so a piece of furniture moved there has to move here too.
import type { SuspectId } from "./interview";
import type { AreaId, PlaceId } from "./plot";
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

/** Where Rae comes into each place, and which way they face. */
export const STARTS: Record<AreaId, Spot & { heading: number }> = {
  museum: { x: -1.5, z: 1.45, heading: 0 },
  tunnel: { x: -4.7, z: 0.45, heading: 0.7 },
  dressing: { x: -4.1, z: 0.35, heading: 0.8 },
  press: { x: -4.1, z: 0.35, heading: 0.8 },
  suite: { x: -4.1, z: 0.35, heading: 0.8 },
  records: { x: -4.1, z: 0.35, heading: 0.8 },
};
/** Where Rae stands after coming back to the first place from the second. */
export const RETURNS: Partial<Record<AreaId, Partial<Record<AreaId, Spot & { heading: number }>>>> = {
  museum: { tunnel: { x: 4.05, z: -0.1, heading: -0.7 }, ...Object.fromEntries((["dressing", "press", "suite", "records"] as const).map((from) => [from, { x: 0.95, z: 0.55, heading: 0.1 }])) },
  press: { suite: { x: 4.0, z: -1.05, heading: -0.6 } },
  suite: { records: { x: 2.9, z: -1.15, heading: -0.3 } },
  tunnel: { dressing: { x: -4.65, z: -1.1, heading: 0.5 }, press: { x: 4.75, z: 0.3, heading: -0.9 } },
};

/** Where the suspects wait, and which way they face (0 is towards the viewer). */
export const WAITING: Record<SuspectId, Spot & { heading: number; area: AreaId; seated?: true }> = {
  curator: { x: 0.1, z: -2.1, heading: -0.15, area: "museum" },
  groundsman: { x: 1.95, z: -1.1, heading: 0.3, area: "tunnel" },
  captain: { x: 1.9, z: -1.22, heading: 0.2, area: "dressing", seated: true },
  commentator: { x: -1.25, z: -0.86, heading: 0.35, area: "press" },
  owner: { x: -0.32, z: -1.08, heading: 0.35, area: "suite" },
};

export const PLACES: Record<PlaceId, Place> = {
  curator: { marker: [0.1, 1.98, -2.1], stand: { x: -0.78, z: -1.7 }, look: [0.1, 1.62, -2.1], camera: [-0.8, 1.72, 1.2], aim: [-0.34, 1.32, -1.9] },
  case: { marker: [0.3, 1.95, -0.55], stand: { x: 1.15, z: -0.2 }, look: [0.3, 1.1, -0.55], camera: [0.9, 1.95, 2.7], aim: [0.68, 1.3, -0.5] },
  prints: { marker: [2.75, 0.35, -0.12], stand: { x: 2.55, z: -0.95 }, look: [2.45, 0, 0.1], camera: [1.6, 2.2, 3.7], aim: [2.4, 0.82, -0.45] },
  book: { marker: [-3.95, 1.25, -1.1], stand: { x: -2.72, z: -0.85 }, look: [-3.95, 0.8, -1.15], camera: [-3.15, 2.1, 1.6], aim: [-3.28, 1.2, -1] },
  balls: { marker: [-2.55, 1.45, -2.3], stand: { x: -1.75, z: -1.55 }, look: [-2.6, 1, -2.36], camera: [-1.9, 1.85, 1], aim: [-2.2, 1.3, -2.2] },
  board: { marker: [2.35, 2.1, -2.6], stand: { x: 1.15, z: -1.95 }, look: [2.35, 1.9, -2.75], camera: [2.05, 1.95, 0.75], aim: [2.05, 1.95, -2.75] },
  shelf: { marker: [2.35, 1.28, -2.5], stand: { x: 1.02, z: -1.75 }, look: [2.35, 0.95, -2.55], camera: [2.25, 1.5, 0.35], aim: [2.36, 0.84, -2.5] },
  door: { marker: [5, 1.75, -0.55], stand: { x: 4.05, z: -0.45 }, look: [5.2, 1.5, -0.55], camera: [2.7, 1.9, 1.9], aim: [4.75, 1.45, -0.6] },
  // The tunnel
  groundsman: { marker: [1.95, 1.98, -1.1], stand: { x: 2.85, z: -0.6 }, look: [1.95, 1.62, -1.1], camera: [1.67, 1.72, 1.87], aim: [2.37, 1.32, -0.88] },
  keys: { marker: [-3.35, 1.5, -1.9], stand: { x: -2.7, z: -1.1 }, look: [-3.35, 1.15, -1.8], camera: [-2.7, 1.85, 1.1], aim: [-3.0, 1.4, -1.8] },
  boots: { marker: [0.07, 0.95, -1.66], stand: { x: 0.75, z: -1.05 }, look: [0.07, 0.6, -1.66], camera: [-0.1, 1.5, 1.1], aim: [0.3, 0.75, -1.5] },
  barrow: { marker: [-1.95, 1.05, 1.62], stand: { x: -1.6, z: 0.72 }, look: [-1.95, 0.6, 1.62], camera: [-1.35, 2.15, 4.1], aim: [-1.75, 0.85, 1.1] },
  pitch: { marker: [5.55, 1.7, 0.35], stand: { x: 4.75, z: 0.3 }, look: [8, 1.5, -1.2], camera: [2.5, 1.9, 2.9], aim: [5.1, 1.35, -0.3] },
  back: { marker: [-5.9, 1.75, 0.2], stand: { x: -5.15, z: 0.2 }, look: [-6, 1.5, 0.2], camera: [-3.4, 1.9, 2.6], aim: [-5.4, 1.4, 0.1] },
  dressing: { marker: [-4.75, 1.72, -1.9], stand: { x: -4.3, z: -1.2 }, look: [-4.75, 1.45, -2], camera: [-3.9, 1.85, 1.5], aim: [-4.4, 1.35, -1.8] },
  // The dressing room
  captain: { marker: [1.9, 1.62, -1.2], stand: { x: 2.8, z: -0.5 }, look: [1.95, 1.2, -1.1], camera: [1.75, 1.8, 2.9], aim: [2.3, 0.95, -0.9] },
  ice: { marker: [-2.75, 1.15, -1.1], stand: { x: -1.95, z: -0.55 }, look: [-2.7, 0.45, -1.05], camera: [-2.3, 2.1, 1.9], aim: [-2.45, 0.6, -1.05] },
  locker: { marker: [-1.6, 1.95, -1.6], stand: { x: -0.85, z: -0.72 }, look: [-1.6, 0.7, -1.75], camera: [-1.5, 1.8, 1.5], aim: [-1.35, 1.1, -1.6] },
  bin: { marker: [4.21, 0.95, -1.45], stand: { x: 3.5, z: -0.78 }, look: [4.2, 0.45, -1.44], camera: [3.55, 2.1, 1.9], aim: [3.85, 0.65, -1.2] },
  exit: { marker: [-4.9, 1.75, 0.2], stand: { x: -4.2, z: 0.2 }, look: [-5, 1.5, 0.2], camera: [-2.6, 1.9, 2.6], aim: [-4.5, 1.4, 0.1] },
  // The press box
  commentator: { marker: [-1.25, 2.02, -0.86], stand: { x: -0.5, z: -0.22 }, look: [-1.25, 1.66, -0.86], camera: [-1.45, 1.75, 2.25], aim: [-0.85, 1.34, -0.65] },
  script: { marker: [0.72, 1.12, -1.5], stand: { x: 1.5, z: -0.92 }, look: [0.8, 0.8, -1.5], camera: [0.45, 2, 0.55], aim: [0.95, 1, -1.4] },
  pad: { marker: [-2.98, 1.12, -1.5], stand: { x: -3.6, z: -0.95 }, look: [-2.98, 0.8, -1.5], camera: [-2.7, 2, 0.6], aim: [-3.15, 1, -1.4] },
  trunk: { marker: [1.15, 0.85, 1.35], stand: { x: 0.33, z: 1.2 }, look: [1.15, 0.25, 1.35], camera: [1.3, 2.35, 4.2], aim: [0.9, 0.65, 1.1] },
  stairs: { marker: [4.07, 1.75, -1.9], stand: { x: 4.0, z: -1.2 }, look: [4.07, 1.5, -2], camera: [2.7, 1.85, 1.6], aim: [3.75, 1.4, -1.8] },
  down: { marker: [-4.9, 1.75, 0.2], stand: { x: -4.2, z: 0.2 }, look: [-5, 1.5, 0.2], camera: [-2.6, 1.9, 2.6], aim: [-4.5, 1.4, 0.1] },
  // The owner's suite
  owner: { marker: [-0.32, 2.06, -1.08], stand: { x: 1.2, z: -0.72 }, look: [-0.32, 1.68, -1.08], camera: [0.4, 1.75, 2.75], aim: [0.45, 1.36, -1.1] },
  safe: { marker: [0.62, 1.42, -1.9], stand: { x: 1.42, z: -1.2 }, look: [0.62, 1.35, -2], camera: [0.45, 1.7, 0.95], aim: [0.8, 1.36, -1.9] },
  bills: { marker: [-2.6, 1.15, -0.95], stand: { x: -1.46, z: -0.75 }, look: [-2.5, 0.8, -0.95], camera: [-2.35, 2.05, 1.55], aim: [-2.1, 0.98, -0.9] },
  brochure: { marker: [3.08, 0.8, 0.57], stand: { x: 2.32, z: 0.42 }, look: [3.08, 0.42, 0.57], camera: [2.45, 2.2, 3.5], aim: [2.7, 0.75, 0.4] },
  straw: { marker: [1.12, 0.42, -1.12], stand: { x: 1.62, z: -0.62 }, look: [1.12, 0, -1.12], camera: [0.95, 2.0, 1.95], aim: [1.25, 0.6, -1.0] },
  leave: { marker: [-4.9, 1.75, 0.2], stand: { x: -4.2, z: 0.2 }, look: [-5, 1.5, 0.2], camera: [-2.6, 1.9, 2.6], aim: [-4.5, 1.4, 0.1] },
  bookcase: { marker: [3.42, 1.5, -1.6], stand: { x: 2.75, z: -1.15 }, look: [3.42, 1.4, -1.8], camera: [2.5, 1.8, 1.5], aim: [3.1, 1.3, -1.7] },
  // The records room
  cabinet: { marker: [0.2, 1.68, -1.55], stand: { x: 1.72, z: -0.98 }, look: [0.4, 1.3, -1.65], camera: [0.3, 1.8, 2.3], aim: [0.42, 1.08, -1.6] },
  ledger: { marker: [-2.05, 1.42, -0.45], stand: { x: -1.32, z: -0.15 }, look: [-2.05, 1.05, -0.42], camera: [-1.75, 2.1, 1.75], aim: [-1.75, 1.08, -0.45] },
  mould: { marker: [3.05, 1.62, -1.55], stand: { x: 2.3, z: -0.95 }, look: [3.1, 1.05, -1.6], camera: [2.55, 1.95, 1.15], aim: [2.9, 1.1, -1.5] },
  machine: { marker: [4.36, 1.2, 0.51], stand: { x: 3.6, z: -0.2 }, look: [4.36, 0.8, 0.51], camera: [2.55, 2.0, 2.6], aim: [4.0, 0.95, 0.2] },
  out: { marker: [-4.9, 1.75, 0.2], stand: { x: -4.2, z: 0.2 }, look: [-5, 1.5, 0.2], camera: [-2.6, 1.9, 2.6], aim: [-4.5, 1.4, 0.1] },
};

export const FLOORS: Record<AreaId, Floor> = {
  museum: {
    minX: -5.15,
    maxX: 5.15,
    minZ: -2.75,
    maxZ: 3.1,
    blocks: [
      [0.3, -0.55, 0.4, 0.4], // the case
      [0.1, -2.1, 0.24, 0.2], // the curator
      [-3.95, -1.15, 0.8, 0.42], // the desk
      [-3.95, -1.9, 0.27, 0.27], // its chair
      [-2.55, -2.36, 0.95, 0.3], // the glass cabinet
      [2.35, -2.55, 0.97, 0.22], // the low cabinet with the old cups
      [3.1, 1.75, 0.75, 0.25], // the bench
      [4.45, -2.25, 0.34, 0.18], // the stumps
      [-1.05, -0.3, 0.14, 0.99], // the rope that is still up
      [-0.65, 0.62, 0.36, 0.08],
      [1.95, 0.83, 0.5, 0.2], // the post that was knocked over
    ],
  },
  tunnel: {
    minX: -5.9,
    maxX: 5.55,
    minZ: -1.95,
    maxZ: 2.35,
    blocks: [
      [1.95, -1.1, 0.26, 0.22], // the groundsman
      [-3.35, -1.78, 0.54, 0.24], // the shelf with the key book
      [-2.27, -1.85, 0.2, 0.16], // two bats
      [-1.68, -1.64, 0.42, 0.22], // the kit bag
      [-0.35, -1.67, 0.88, 0.24], // the bench
      [1.02, -1.7, 0.16, 0.16], // the bucket
      [3.0, -1.52, 0.62, 0.32], // the line marker
      [4.5, -1.2, 0.95, 0.62], // the roller
      [-2.0, 1.65, 0.95, 0.5], // the wheelbarrow
      [5, 1.95, 0.14, 0.14], // the cones
    ],
  },
  dressing: {
    minX: -4.85,
    maxX: 4.85,
    minZ: -1.95,
    maxZ: 2.35,
    blocks: [
      [0.4, -1.52, 2.42, 0.47], // the lockers and the bench
      [1.95, -0.78, 0.34, 0.32], // the captain's feet
      [-3.55, -1.42, 0.87, 0.33], // the physio's couch
      [-2.62, -0.98, 0.17, 0.17], // the bucket
      [3.3, -1.66, 0.3, 0.32], // the fridge
      [4.22, -1.42, 0.17, 0.17], // the bin
      [3.4, 1.7, 0.72, 0.3], // the kit bag and bats
      [-3.35, 1.75, 0.3, 0.25], // the crate of balls
    ],
  },
  press: {
    minX: -4.85,
    maxX: 4.85,
    minZ: -1.95,
    maxZ: 2.35,
    blocks: [
      [-0.55, -1.62, 2.82, 0.36], // the desk
      [-2.05, -0.95, 0.29, 0.3], // the two chairs
      [-0.42, -0.98, 0.29, 0.3],
      [-1.25, -0.86, 0.24, 0.2], // the commentator
      [3.02, -1.18, 0.33, 0.33], // the camera
      [1.15, 1.26, 0.44, 0.42], // its open case
      [4.62, 1.62, 0.3, 0.44], // the cupboard
      [-4.55, -1.5, 0.26, 0.26], // the plant
      [-4.45, 1.75, 0.26, 0.26], // the coat stand
    ],
  },
  suite: {
    minX: -4.85,
    maxX: 4.85,
    minZ: -1.95,
    maxZ: 2.35,
    blocks: [
      [-2.72, -1.2, 0.92, 0.68], // the desk and its chair
      [-0.62, -1.62, 0.24, 0.24], // the globe
      [-0.32, -1.08, 0.24, 0.2], // the owner
      [1.52, -1.85, 0.46, 0.12], // the painting that hid the safe
      [3.42, -1.76, 0.92, 0.22], // the bookcase
      [4.55, -0.95, 0.24, 0.24], // the tall lamp
      [4.42, 0.42, 0.5, 1.0], // the sofa
      [3.1, 0.52, 0.38, 0.54], // the low table
      [-4.5, 1.72, 0.26, 0.4], // the drinks
    ],
  },
  records: {
    minX: -4.85,
    maxX: 4.85,
    minZ: -1.95,
    maxZ: 2.35,
    blocks: [
      [-2.81, -1.77, 1.48, 0.2], // the shelves
      [-2.35, -1.3, 0.26, 0.2], // the ladder
      [-4.61, -1.0, 0.24, 0.2], // two boxes
      [-2.05, -0.42, 0.34, 0.24], // the stand with the sales book
      [0.2, -1.78, 1.26, 0.22], // the cabinet
      [3.42, -1.62, 0.95, 0.37], // the workbench
      [3.28, 0.42, 0.19, 0.19], // the stool
      [4.42, 0.45, 0.45, 0.63], // the desk
      [4.45, 1.95, 0.35, 0.32], // the crates
      [-4.3, 1.72, 0.38, 0.32],
    ],
  },
};
