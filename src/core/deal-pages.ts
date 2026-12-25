import type { ListContent } from "../content";
import type { Random } from "./deck";
import { GOLDEN_RATE, MAX_BOXES, MULTI_BOX_RATE, TRAP_RATE } from "./rules";
import type { ListItem } from "./state";

const pick = (count: number, random: Random) => Math.floor(random() * count);

function dealItem(text: string, canBeGolden: boolean, random: Random): ListItem {
  // The low end of the random numbers gives the hardest result, here and below, so that tests
  // can ask for the plainest or the hardest lists.
  const count = random() < MULTI_BOX_RATE ? MAX_BOXES - pick(MAX_BOXES - 1, random) : 1;
  const golden = canBeGolden && random() < GOLDEN_RATE;
  return { text, boxes: Array.from({ length: count }, () => false), trap: false, golden };
}

/** Turns some of the first pages of a list into items to check, and may hide a trap in them. */
export function dealPages(
  content: ListContent,
  maxPages: number,
  traps: readonly string[],
  goldenItems: boolean,
  random: Random
): ListItem[][] {
  const max = Math.min(maxPages, content.pages.length);
  const pages = content.pages
    .slice(0, max - pick(max, random))
    .map((texts) => texts.map((text) => dealItem(text, goldenItems, random)));

  if (random() < TRAP_RATE) {
    const text = traps[pick(traps.length, random)];
    const page = pages[pick(pages.length, random)];
    if (text !== undefined && page) {
      page.splice(pick(page.length + 1, random), 0, {
        text,
        boxes: [false],
        trap: true,
        golden: false,
      });
    }
  }
  return pages;
}
