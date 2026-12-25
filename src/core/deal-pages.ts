import type { Ability, ListContent, QuoteContent } from "../content";
import type { Random } from "./deck";
import { makeTypo } from "./make-typo";
import { GOLDEN_RATE, MAX_BOXES, MULTI_BOX_RATE, QUOTE_RATE, TRAP_RATE, TYPO_RATE } from "./rules";
import type { HiddenQuote, ListItem } from "./state";

const pick = (count: number, random: Random) => Math.floor(random() * count);

function dealItem(text: string, abilities: ReadonlySet<Ability>, random: Random): ListItem {
  // The low end of the random numbers gives the hardest result, here and below, so that tests
  // can ask for the plainest or the hardest lists.
  const count = random() < MULTI_BOX_RATE ? MAX_BOXES - pick(MAX_BOXES - 1, random) : 1;
  return {
    text,
    boxes: Array.from({ length: count }, () => false),
    trap: false,
    golden: abilities.has("golden-items") && random() < GOLDEN_RATE,
    typo: abilities.has("fix-typos") && random() < TYPO_RATE ? makeTypo(text, random) : null,
  };
}

/** Turns some of the first pages of a list into items to check, and may hide a trap in them. */
export function dealPages(
  content: ListContent,
  maxPages: number,
  traps: readonly string[],
  abilities: ReadonlySet<Ability>,
  random: Random
): ListItem[][] {
  const max = Math.min(maxPages, content.pages.length);
  const pages = content.pages
    .slice(0, max - pick(max, random))
    .map((texts) => texts.map((text) => dealItem(text, abilities, random)));

  if (random() < TRAP_RATE) {
    const text = traps[pick(traps.length, random)];
    const page = pages[pick(pages.length, random)];
    if (text !== undefined && page) {
      const trap = { text, boxes: [false], trap: true, golden: false, typo: null };
      page.splice(pick(page.length + 1, random), 0, trap);
    }
  }
  return pages;
}

/** May hide one of the quotes that aren't saved yet in the pages of a list. */
export function dealQuote(
  pages: readonly (readonly ListItem[])[],
  quotes: readonly QuoteContent[],
  saved: readonly string[],
  random: Random
): HiddenQuote | null {
  if (random() >= QUOTE_RATE) return null;
  const left = quotes.filter(({ id }) => !saved.includes(id));
  const quote = left[pick(left.length, random)];
  if (!quote) return null;
  const page = pick(pages.length, random);
  return { id: quote.id, page, position: pick((pages[page]?.length ?? 0) + 1, random) };
}
