/** Picks a list this player has not had lately. "seen" holds ids, oldest first. */
export function pickFresh<T extends { id: string }>(
  lists: readonly T[],
  seen: readonly string[],
  random: () => number = Math.random,
): T {
  const fresh = lists.filter((list) => !seen.includes(list.id));
  if (fresh.length > 0) return fresh[Math.floor(random() * fresh.length)]!;
  return [...lists].sort((a, b) => seen.lastIndexOf(a.id) - seen.lastIndexOf(b.id))[0]!;
}
