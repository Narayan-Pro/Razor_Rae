// Small checks for things that come from outside, such as a link. They throw when something does not fit.

export function need<T>(value: T | null | undefined | false): T {
  if (value === null || value === undefined || value === false) throw new Error("This does not fit");
  return value;
}
export function list(value: unknown, most = 500): unknown[] {
  need(Array.isArray(value) && value.length <= most);
  return value as unknown[];
}
/** The thing at a place in a list. */
export const at = <T,>(things: readonly T[], place: unknown): T => need(Number.isInteger(place) ? things[place as number] : null);
/** Words that somebody typed. */
export const words = (value: unknown): string => {
  need(typeof value === "string");
  return (value as string).slice(0, 60);
};
