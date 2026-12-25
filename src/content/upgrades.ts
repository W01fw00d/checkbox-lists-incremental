/** Something an upgrade changes other than points. */
export type Ability =
  | "bigger-checkboxes"
  | "faster-lists"
  | "red-traps"
  | "skip-checked"
  | "golden-items"
  | "better-page-bonus"
  | "collapse-checked"
  | "collapse-boxes"
  | "fix-typos"
  | "red-typos"
  | "auto-mouse"
  | "careful-mice"
  | "clever-mice"
  | "orderly-mice"
  | "quote-mice";

/** Things that the player collects. For upgrades, each level counts. */
export type Collection = "upgrades" | "quotes" | "achievements";

/** What the player gets for buying an upgrade once. */
export interface UpgradeLevel {
  readonly description: string;
  readonly cost: number;
}

/** An upgrade, with its first level. */
export interface UpgradeContent extends UpgradeLevel {
  /** Stable and unique: game state refers to upgrades by id. */
  readonly id: string;
  readonly title: string;
  /** For upgrades that can be bought several times: the levels after the first, in order. */
  readonly moreLevels?: readonly UpgradeLevel[];
  /** The upgrade that reveals this one once bought, or null for the center of the tree. */
  readonly parentId: string | null;
  /** Another upgrade that has to be bought too, before this one is revealed. */
  readonly alsoNeeds?: string;
  /** Points that each level adds to every checkbox checked from then on. */
  readonly pointsPerCheck: number;
  /** Adds one more of those points for every so many things the player has. */
  readonly pointFor?: { readonly every: number; readonly of: Collection };
  readonly ability?: Ability;
}

export function upgradeLevels(upgrade: UpgradeContent): readonly UpgradeLevel[] {
  return [upgrade, ...(upgrade.moreLevels ?? [])];
}

/**
 * The shop places these on screen by itself, from their parents and order. This order leaves the
 * most space between them, and the fewest crossed lines to upgrades that need two others.
 */
export const UPGRADES: readonly UpgradeContent[] = [
  {
    id: "working-pen",
    title: "A pen that works",
    description: "Found on the ninth try, at the bottom of the drawer.",
    cost: 10,
    parentId: null,
    pointsPerCheck: 1,
  },

  {
    id: "red-traps",
    title: "Teacher's red pen",
    description: "Marks the items you should not check. It enjoys this.",
    cost: 40,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "red-traps",
  },
  {
    id: "golden-items",
    title: "Gold ink",
    description: "Some items in new lists turn golden, and give 5 times the points.",
    cost: 250,
    parentId: "red-traps",
    pointsPerCheck: 0,
    ability: "golden-items",
  },

  {
    id: "bigger-checkboxes",
    title: "Bigger checkboxes",
    description: "Same boxes, but they've been eating well.",
    cost: 20,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "bigger-checkboxes",
  },
  {
    id: "collapse-checked",
    title: "Gravity",
    description: "Checked items collapse, and the next one falls under your mouse.",
    cost: 200,
    parentId: "bigger-checkboxes",
    pointsPerCheck: 0,
    ability: "collapse-checked",
  },
  {
    id: "collapse-boxes",
    title: "Pocket gravity",
    description: "In items with several boxes, the next box slides under your mouse, too.",
    cost: 300,
    parentId: "collapse-checked",
    pointsPerCheck: 0,
    ability: "collapse-boxes",
  },
  {
    id: "faster-lists",
    title: "Paper shredder",
    description: "Completed lists disappear faster. So does the evidence.",
    cost: 100,
    parentId: "bigger-checkboxes",
    pointsPerCheck: 0,
    ability: "faster-lists",
  },

  {
    id: "office-comforts",
    title: "Office comforts",
    description: "Strong coffee. You can now hear colours and tick boxes.",
    cost: 30,
    moreLevels: [
      { description: "Finger stretches. Warm up before any serious admin.", cost: 40 },
      {
        description: "Ergonomic chair. Has eleven levers. Nobody knows what nine of them do.",
        cost: 50,
      },
      {
        description:
          "Motivational poster. A kitten on a branch. It believes in you, or it is stuck.",
        cost: 60,
      },
    ],
    parentId: "working-pen",
    pointsPerCheck: 1,
  },
  {
    id: "unfair-advantages",
    title: "Unfair advantages",
    description: "Coffee for the coffee. It was looking tired.",
    cost: 120,
    moreLevels: [
      { description: "Decaf for your enemies. You're not faster. They're slower.", cost: 150 },
      {
        description: "Personal trainer for thumbs. Shouts at them, but in a supportive way.",
        cost: 180,
      },
    ],
    parentId: "office-comforts",
    pointsPerCheck: 2,
  },
  {
    id: "special-orders",
    title: "Special orders",
    description: "Spare index finger. No receipt, no questions.",
    cost: 220,
    moreLevels: [
      {
        description: "The tenth lever. Pulled it. Something in another building moved.",
        cost: 260,
      },
      { description: "Small throne. Technically still office furniture.", cost: 300 },
    ],
    parentId: "unfair-advantages",
    pointsPerCheck: 3,
  },
  {
    id: "career-growth",
    title: "Career growth",
    description: "Slightly higher branch. The kitten has been promoted.",
    cost: 350,
    moreLevels: [
      { description: "Poster of you. Now the kitten has someone to look up to.", cost: 400 },
    ],
    parentId: "special-orders",
    pointsPerCheck: 4,
  },
  {
    id: "loyalty-card",
    title: "Loyalty card",
    description: "+1 point per check for every 4 upgrades. The tenth coffee is still not free.",
    cost: 500,
    parentId: "career-growth",
    pointsPerCheck: 0,
    pointFor: { every: 4, of: "upgrades" },
  },
  {
    id: "library-card",
    title: "Library card",
    description:
      "+1 point per check for every 2 quotes. The books are read by nobody. They told me so.",
    cost: 600,
    parentId: "loyalty-card",
    pointsPerCheck: 0,
    pointFor: { every: 2, of: "quotes" },
  },
  {
    id: "trophy-cabinet",
    title: "Trophy cabinet",
    description:
      "+1 point per check for every 2 achievements. The glass is cleaner than the trophies.",
    cost: 700,
    parentId: "library-card",
    pointsPerCheck: 0,
    pointFor: { every: 2, of: "achievements" },
  },

  {
    id: "better-page-bonus",
    title: "Better stapler",
    description: "Every page after the first counts double for the bonus.",
    cost: 300,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "better-page-bonus",
  },

  {
    id: "skip-checked",
    title: "Tab key with ambition",
    description: "Tab jumps over the checked items. It has places to be.",
    cost: 60,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "skip-checked",
  },

  {
    id: "fix-typos",
    title: "Half a dictionary",
    description:
      "Click a text, or press Enter on its box, to edit it. Fixed typos give 3 times the points.",
    cost: 90,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "fix-typos",
  },
  {
    id: "red-typos",
    title: "Angry proofreader",
    description: "Paints the misspelt words red, and sighs.",
    cost: 160,
    parentId: "fix-typos",
    pointsPerCheck: 0,
    ability: "red-typos",
  },

  {
    id: "mouse",
    title: "Automatic mice",
    description: "Clicks a box every 3 seconds. Falls for the odd trap.",
    cost: 150,
    moreLevels: [
      { description: "The first one looked lonely.", cost: 400 },
      { description: "Nobody bought this one. It just came.", cost: 800 },
    ],
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "auto-mouse",
  },
  {
    id: "clever-mice",
    title: "Night school for mice",
    description: "They stop clicking on traps. They have started taking notes.",
    cost: 1200,
    parentId: "mouse",
    alsoNeeds: "red-traps",
    pointsPerCheck: 0,
    ability: "clever-mice",
  },
  {
    id: "careful-mice",
    title: "Mouse etiquette",
    description: "The mice leave the items with typos to you.",
    cost: 350,
    parentId: "mouse",
    alsoNeeds: "fix-typos",
    pointsPerCheck: 0,
    ability: "careful-mice",
  },
  {
    id: "orderly-mice",
    title: "Mice in a queue",
    description: "They start with the first box on the list. It was a long meeting.",
    cost: 700,
    parentId: "mouse",
    alsoNeeds: "collapse-checked",
    pointsPerCheck: 0,
    ability: "orderly-mice",
  },
  {
    id: "quote-mice",
    title: "Book club for mice",
    description: "They save the quotes first. They say the book was better.",
    cost: 900,
    parentId: "orderly-mice",
    pointsPerCheck: 0,
    ability: "quote-mice",
  },
];
