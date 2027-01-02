// The marks of the quick game: points for every player in the right spot, and nothing is ever taken off. The story counts pairs instead.
import { inOrder, ORDER, type Shelf } from "../museum/order";

export const SPOT_POINTS = 2;
export const MOST_POINTS = ORDER.players * SPOT_POINTS;

/** How many of the five players are in the right spot. */
export function spotsRight(shelf: Shelf): number {
  const right = inOrder(shelf);
  return shelf.names.filter((name, i) => name === right[i]).length;
}
