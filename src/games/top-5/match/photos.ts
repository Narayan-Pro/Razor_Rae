// The player photos. Each one is two pictures, the player and what is behind them, so it has depth.
import list from "./photos.json";

export interface Credit { by: string; licence: string; licenceLink: string; page: string }
interface Photo extends Credit { file: string }

const PHOTOS: Record<string, Photo> = list;
const FILES = import.meta.glob<string>("./players/*.webp", { query: "?url", import: "default", eager: true });

/** Shown behind the name of a player who has no free photo. */
const SPARE = "no-photo";

export interface Pictures { back: string; front?: string }

export const sparePicture = FILES[`./players/${SPARE}-back.webp`]!;

export function picturesOf(name: string): Pictures {
  const file = PHOTOS[name]?.file;
  const back = FILES[`./players/${file}-back.webp`];
  return back ? { back, front: FILES[`./players/${file}-front.webp`] } : { back: sparePicture };
}

/** Who took each photo on the screens. The free licences ask us to say so. */
export function creditsFor(names: string[]): { name: string; credit: Credit }[] {
  const credits = names.flatMap((name) => (PHOTOS[name] ? [{ name, credit: PHOTOS[name] }] : []));
  if (credits.length < names.length) credits.push({ name: "Stumps and ball", credit: PHOTOS[SPARE]! });
  return [...credits, { name: "The ground", credit: PHOTOS.ground! }];
}
