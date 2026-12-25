/** Something an upgrade changes other than points. */
export type Ability = "clickable-rows" | "bigger-checkboxes" | "faster-lists";

export interface UpgradeContent {
  /** Stable and unique: game state refers to upgrades by id. */
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly cost: number;
  /** The upgrade that reveals this one once bought, or null for the center of the tree. */
  readonly parentId: string | null;
  /** Points added to every checkbox checked from then on. */
  readonly pointsPerCheck: number;
  readonly ability?: Ability;
}

/** The shop places these on screen by itself, from their parents and order. */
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
    parentId: "working-pen",
    pointsPerCheck: 1,
  },
  {
    id: "ergonomic-chair",
    title: "Ergonomic chair",
    description: "Has eleven levers. Nobody knows what nine of them do.",
    cost: 50,
    parentId: "working-pen",
    pointsPerCheck: 1,
  },
  {
    id: "motivational-poster",
    title: "Motivational poster",
    description: "A kitten on a branch. It believes in you, or it is stuck.",
    cost: 60,
    parentId: "working-pen",
    pointsPerCheck: 1,
  },
  {
    id: "clickable-rows",
    title: "Generous aim",
    description: "Click anywhere on a row to check it. Close enough counts.",
    cost: 20,
    parentId: "working-pen",
    pointsPerCheck: 0,
    ability: "clickable-rows",
  },

  {
    id: "coffee-for-coffee",
    title: "Coffee for the coffee",
    description: "It was looking tired.",
    cost: 120,
    parentId: "strong-coffee",
    pointsPerCheck: 2,
  },
  {
    id: "enemy-decaf",
    title: "Decaf for your enemies",
    description: "You're not faster. They're slower.",
    cost: 150,
    parentId: "strong-coffee",
    pointsPerCheck: 2,
  },
  {
    id: "thumb-trainer",
    title: "Personal trainer for thumbs",
    description: "Shouts at them, but in a supportive way.",
    cost: 180,
    parentId: "finger-stretches",
    pointsPerCheck: 2,
  },
  {
    id: "spare-finger",
    title: "Spare index finger",
    description: "No receipt, no questions.",
    cost: 220,
    parentId: "finger-stretches",
    pointsPerCheck: 3,
  },
  {
    id: "chair-tenth-lever",
    title: "The tenth lever",
    description: "Pulled it. Something in another building moved.",
    cost: 260,
    parentId: "ergonomic-chair",
    pointsPerCheck: 3,
  },
  {
    id: "small-throne",
    title: "Small throne",
    description: "Technically still office furniture.",
    cost: 300,
    parentId: "ergonomic-chair",
    pointsPerCheck: 3,
  },
  {
    id: "higher-branch",
    title: "Slightly higher branch",
    description: "The kitten has been promoted.",
    cost: 350,
    parentId: "motivational-poster",
    pointsPerCheck: 4,
  },
  {
    id: "poster-of-you",
    title: "Poster of you",
    description: "Now the kitten has someone to look up to.",
    cost: 400,
    parentId: "motivational-poster",
    pointsPerCheck: 4,
  },
  {
    id: "bigger-checkboxes",
    title: "Bigger checkboxes",
    description: "Same boxes, but they've been eating well.",
    cost: 80,
    parentId: "clickable-rows",
    pointsPerCheck: 0,
    ability: "bigger-checkboxes",
  },
  {
    id: "faster-lists",
    title: "Paper shredder",
    description: "Completed lists disappear faster. So does the evidence.",
    cost: 100,
    parentId: "clickable-rows",
    pointsPerCheck: 0,
    ability: "faster-lists",
  },
];
