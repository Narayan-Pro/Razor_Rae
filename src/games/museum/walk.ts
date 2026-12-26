// Finds a way across the museum floor, around the furniture. Distances are in metres,
// with x to the right and z towards the viewer.
export interface Spot {
  x: number;
  z: number;
}

/** A box on the floor that nobody can walk through: its middle, then half its width and depth. */
export type Block = readonly [x: number, z: number, halfX: number, halfZ: number];

export interface Floor {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  blocks: readonly Block[];
}

const STEP = 0.1;
/** How much room Rae needs on each side. */
const GIRTH = 0.28;

export function isFree(floor: Floor, { x, z }: Spot, girth = GIRTH): boolean {
  if (x < floor.minX + girth || x > floor.maxX - girth || z < floor.minZ + girth || z > floor.maxZ - girth) return false;
  return !floor.blocks.some(([bx, bz, hx, hz]) => Math.abs(x - bx) < hx + girth && Math.abs(z - bz) < hz + girth);
}

function clear(floor: Floor, a: Spot, b: Spot): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (STEP / 10));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (!isFree(floor, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false;
  }
  return true;
}

/** The points to walk through, without the start. Goes to the nearest free place if the target is blocked. */
export function findPath(floor: Floor, from: Spot, to: Spot): Spot[] {
  const columns = Math.round((floor.maxX - floor.minX) / STEP) + 1;
  const rows = Math.round((floor.maxZ - floor.minZ) / STEP) + 1;
  const spot = (i: number): Spot => ({ x: floor.minX + (i % columns) * STEP, z: floor.minZ + Math.floor(i / columns) * STEP });
  const free = Array.from({ length: columns * rows }, (_, i) => isFree(floor, spot(i)));
  const nearest = (p: Spot) => {
    let best = -1;
    let least = Infinity;
    free.forEach((ok, i) => {
      if (!ok) return;
      const q = spot(i);
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < least) [best, least] = [i, d];
    });
    return best;
  };
  const start = nearest(from);
  const goal = nearest(to);
  if (start < 0 || goal < 0) return [];

  const cost = new Float64Array(free.length).fill(Infinity);
  const guess = new Float64Array(free.length).fill(Infinity);
  const came = new Int32Array(free.length).fill(-1);
  const end = spot(goal);
  const ahead = (i: number) => Math.hypot(spot(i).x - end.x, spot(i).z - end.z);
  const open = new Set([start]);
  cost[start] = 0;
  guess[start] = ahead(start);
  while (open.size > 0) {
    let here = -1;
    for (const i of open) if (here < 0 || guess[i]! < guess[here]!) here = i;
    if (here === goal) break;
    open.delete(here);
    const column = here % columns;
    const row = Math.floor(here / columns);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const c = column + dc;
        const r = row + dr;
        if ((!dc && !dr) || c < 0 || r < 0 || c >= columns || r >= rows) continue;
        const next = r * columns + c;
        // No cutting across the corner of a block.
        if (!free[next] || !free[row * columns + c] || !free[r * columns + column]) continue;
        const total = cost[here]! + Math.hypot(dc, dr) * STEP;
        if (total >= cost[next]!) continue;
        cost[next] = total;
        guess[next] = total + ahead(next);
        came[next] = here;
        open.add(next);
      }
    }
  }
  if (start !== goal && came[goal] === -1) return [];

  const way: Spot[] = [];
  for (let i = goal; i !== -1; i = came[i]!) way.unshift(spot(i));
  if (isFree(floor, to)) way[way.length - 1] = to;
  // Pull the path straight wherever nothing is in the way.
  const path: Spot[] = [];
  let at = isFree(floor, from) ? from : way[0]!;
  let i = 0;
  while (i < way.length) {
    let far = i;
    for (let j = way.length - 1; j > i; j--) {
      if (clear(floor, at, way[j]!)) {
        far = j;
        break;
      }
    }
    at = way[far]!;
    path.push(at);
    i = far + 1;
  }
  return path;
}

/** One step for the arrow keys. Slides along anything in the way. */
export function slide(floor: Floor, from: Spot, dx: number, dz: number): Spot {
  const tries = [
    { x: from.x + dx, z: from.z + dz },
    { x: from.x + dx, z: from.z },
    { x: from.x, z: from.z + dz },
  ];
  return tries.find((spot) => isFree(floor, spot)) ?? from;
}
