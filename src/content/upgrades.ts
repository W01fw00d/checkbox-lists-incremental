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

export interface UpgradeContent {
  /** Stable and unique: game state refers to upgrades by id. */
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly cost: number;
  /** The upgrade that reveals this one once bought, or null for the center of the tree. */
  readonly parentId: string | null;
  /** Another upgrade that has to be bought too, before this one is revealed. */
  readonly alsoNeeds?: string;
  /** Points added to every checkbox checked from then on. */
  readonly pointsPerCheck: number;
  readonly ability?: Ability;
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
    id: "better-page-bonus",
    title: "Better stapler",
    description: "Every page after the first counts double for the bonus.",
    cost: 300,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "better-page-bonus",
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
    id: "skip-checked",
    title: "Tab key with ambition",
    description: "Tab jumps over the checked items. It has places to be.",
    cost: 60,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "skip-checked",
  },

  {
    id: "strong-coffee",
    title: "Strong coffee",
    description: "You can now hear colours and tick boxes.",
    cost: 30,
    parentId: "working-pen",
    pointsPerCheck: 1,
  },
  {
    id: "finger-stretches",
    title: "Finger stretches",
    description: "Warm up before any serious admin.",
    cost: 40,
    parentId: "strong-coffee",
    pointsPerCheck: 1,
  },
  {
    id: "ergonomic-chair",
    title: "Ergonomic chair",
    description: "Has eleven levers. Nobody knows what nine of them do.",
    cost: 50,
    parentId: "finger-stretches",
    pointsPerCheck: 1,
  },
  {
    id: "motivational-poster",
    title: "Motivational poster",
    description: "A kitten on a branch. It believes in you, or it is stuck.",
    cost: 60,
    parentId: "ergonomic-chair",
    pointsPerCheck: 1,
  },
  {
    id: "coffee-for-coffee",
    title: "Coffee for the coffee",
    description: "It was looking tired.",
    cost: 120,
    parentId: "motivational-poster",
    pointsPerCheck: 2,
  },
  {
    id: "enemy-decaf",
    title: "Decaf for your enemies",
    description: "You're not faster. They're slower.",
    cost: 150,
    parentId: "coffee-for-coffee",
    pointsPerCheck: 2,
  },
  {
    id: "thumb-trainer",
    title: "Personal trainer for thumbs",
    description: "Shouts at them, but in a supportive way.",
    cost: 180,
    parentId: "enemy-decaf",
    pointsPerCheck: 2,
  },
  {
    id: "spare-finger",
    title: "Spare index finger",
    description: "No receipt, no questions.",
    cost: 220,
    parentId: "thumb-trainer",
    pointsPerCheck: 3,
  },
  {
    id: "chair-tenth-lever",
    title: "The tenth lever",
    description: "Pulled it. Something in another building moved.",
    cost: 260,
    parentId: "spare-finger",
    pointsPerCheck: 3,
  },
  {
    id: "small-throne",
    title: "Small throne",
    description: "Technically still office furniture.",
    cost: 300,
    parentId: "chair-tenth-lever",
    pointsPerCheck: 3,
  },
  {
    id: "higher-branch",
    title: "Slightly higher branch",
    description: "The kitten has been promoted.",
    cost: 350,
    parentId: "small-throne",
    pointsPerCheck: 4,
  },
  {
    id: "poster-of-you",
    title: "Poster of you",
    description: "Now the kitten has someone to look up to.",
    cost: 400,
    parentId: "higher-branch",
    pointsPerCheck: 4,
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
    title: "A mouse",
    description: "Clicks a box every 3 seconds. Falls for the odd trap.",
    cost: 150,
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
    description: "The mice leave the items with typos to you, unless you change it in the options.",
    cost: 350,
    parentId: "mouse",
    alsoNeeds: "fix-typos",
    pointsPerCheck: 0,
    ability: "careful-mice",
  },
  {
    id: "second-mouse",
    title: "A second mouse",
    description: "The first one looked lonely.",
    cost: 400,
    parentId: "mouse",
    pointsPerCheck: 0,
    ability: "auto-mouse",
  },
  {
    id: "third-mouse",
    title: "A third mouse",
    description: "Nobody bought this one. It just came.",
    cost: 800,
    parentId: "second-mouse",
    pointsPerCheck: 0,
    ability: "auto-mouse",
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
