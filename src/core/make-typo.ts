import type { Random } from "./deck";

/** Misspells one word of a text, or returns null if every word is too short for that. */
export function makeTypo(text: string, random: Random): string | null {
  const pick = <T>(options: readonly T[]) => options[Math.floor(random() * options.length)];

  const word = pick([...text.matchAll(/[a-z]{4,}/gi)]);
  if (!word) return null;
  const letters = [...word[0]];

  // Only inside the word, as it is harder to read without its first or last letter.
  const inside = letters.map((_, i) => i).slice(1, -1);
  const swappable = inside.slice(0, -1).filter((i) => letters[i] !== letters[i + 1]);
  const typos = [
    ...swappable.map((i) => [i, 2, `${letters[i + 1]}${letters[i]}`] as const),
    ...inside.map((i) => [i, 1, ""] as const), // A missing letter.
    ...inside.map((i) => [i, 1, `${letters[i]}${letters[i]}`] as const), // A double letter.
  ];
  const typo = pick(typos);
  if (!typo) return null;
  const [start, length, replacement] = typo;
  letters.splice(start, length, replacement);
  return text.slice(0, word.index) + letters.join("") + text.slice(word.index + word[0].length);
}

/** Forgives what the player can't see: extra spaces, capitals and the quotes phones write. */
export function isSameText(a: string, b: string): boolean {
  const simplify = (text: string) =>
    text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
  return simplify(a) === simplify(b);
}
