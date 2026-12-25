/** Things the game counts from the start, which only ever go up. */
export const COUNTERS = [
  "checks",
  "lists",
  "points",
  "traps",
  "golden",
  "typos",
  "upgrades",
  "quotes",
  "mouse-checks",
  "mouse-traps",
] as const;
export type Counter = (typeof COUNTERS)[number];

export interface AchievementContent {
  readonly title: string;
  readonly description: string;
  readonly counter: Counter;
  /** What the counter has to reach. */
  readonly goal: number;
}

/** Jokes that give nothing, in the order they are shown. */
export const ACHIEVEMENTS: readonly AchievementContent[] = [
  {
    title: "It begins",
    description: "Check your first item. There is no going back, but there never was.",
    counter: "checks",
    goal: 1,
  },
  {
    title: "Mild wrist pain",
    description: "Check 100 items.",
    counter: "checks",
    goal: 100,
  },
  {
    title: "Your doctor would like a word",
    description: "Check 1,000 items.",
    counter: "checks",
    goal: 1000,
  },
  {
    title: "Closure",
    description: "Complete a list. That's one thing in your life that is finished.",
    counter: "lists",
    goal: 1,
  },
  {
    title: "Employee of the month",
    description: "Complete 50 lists. You were the only candidate.",
    counter: "lists",
    goal: 50,
  },
  {
    title: "You can't take it with you",
    description: "Earn 10,000 points in total.",
    counter: "points",
    goal: 10_000,
  },
  {
    title: "It literally said not to",
    description: "Fall for a trap.",
    counter: "traps",
    goal: 1,
  },
  {
    title: "Trust issues (none)",
    description: "Fall for 10 traps.",
    counter: "traps",
    goal: 10,
  },
  {
    title: "Not real gold",
    description: "Check 10 golden items. Do not bite them.",
    counter: "golden",
    goal: 10,
  },
  {
    title: "Fun at parties",
    description: "Fix 10 typos that nobody asked you to fix.",
    counter: "typos",
    goal: 10,
  },
  {
    title: "Retail therapy",
    description: "Buy 10 upgrades.",
    counter: "upgrades",
    goal: 10,
  },
  {
    title: "Unpaid interns",
    description: "Let the mice check 100 items.",
    counter: "mouse-checks",
    goal: 100,
  },
  {
    title: "The cheese was a lie",
    description: "Watch the mice fall for 5 traps.",
    counter: "mouse-traps",
    goal: 5,
  },
  {
    title: "Did you hear that?",
    description: "Save a quote.",
    counter: "quotes",
    goal: 1,
  },
  {
    title: "First day",
    description: "Save 20 quotes. The chair is warm.",
    counter: "quotes",
    goal: 20,
  },
];
