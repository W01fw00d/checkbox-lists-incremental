/** Returns a number in [0, 1), like Math.random. */
export type Random = () => number;

function shuffle<T>(source: readonly T[], random: Random): T[] {
  const pool = [...source];
  const result: T[] = [];
  while (pool.length > 0) {
    result.push(...pool.splice(Math.floor(random() * pool.length), 1));
  }
  return result;
}

/** Shuffles ids into a new queue that never starts with the one just shown. */
export function dealQueue(
  ids: readonly string[],
  lastId: string | undefined,
  random: Random
): string[] {
  const queue = shuffle(ids, random);
  const [first, ...rest] = queue;
  return first !== undefined && first === lastId ? [...rest, first] : queue;
}
