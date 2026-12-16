export interface ListContent {
  /** Stable and unique: game state refers to lists by id. */
  readonly id: string;
  readonly title: string;
  /** Any number of items, at least one. */
  readonly items: readonly string[];
}

export const LISTS: readonly ListContent[] = [
  {
    id: "normal-dinner",
    title: "Groceries for a perfectly normal dinner",
    items: [
      "One (1) spaghetto",
      "Milk, but from a cow I'd get along with",
      "Boneless water",
      "400 lemons (no follow-up questions)",
      "A baguette long enough to settle the argument",
    ],
  },
  {
    id: "moon-base",
    title: "Supplies for my totally legal moon base",
    items: [
      "Moon-rated bubble wrap",
      'Doormat that says "Wipe your craters"',
      "Curtains (the Earth keeps staring)",
      "Cheese, in case the rumours are false",
      "Extension cord, 384,400 km",
    ],
  },
  {
    id: "cat-chores",
    title: "Chores, according to the cat",
    items: [
      "Knock the glass off the table",
      "Scream at the empty hallway",
      "Sit on the one important document",
      "Request door be opened. Do not use door",
      "Nap until it is time for the main nap",
    ],
  },
  {
    id: "wizard-hardware",
    title: "Wizard's trip to the hardware store",
    items: [
      "Staff, 6 ft, pre-gnarled",
      "WD-40 for the dungeon door",
      "Cauldron descaler",
      "Beard-safe safety goggles",
      "Return the cursed ladder (it only goes down)",
    ],
  },
  {
    id: "weekend-1346",
    title: "Things to pack for a weekend in 1346",
    items: [
      "Hand sanitizer. All of it",
      "Phone charger (be optimistic)",
      "A turnip, for currency",
      "Convincing explanation for my trousers",
      "Leave the rats where they are",
    ],
  },
  {
    id: "dragon-home",
    title: "Dragon's home improvement plan",
    items: [
      "Re-fluff the gold pile",
      "Replace smoke detector (again)",
      "Install knight-sized cat flap",
      "Descale bathtub, then self",
      "Get the princess's Wi-Fi password",
    ],
  },
  {
    id: "villain-monday",
    title: "Villain's Monday to-do list",
    items: [
      "Feed the sharks",
      "Recharge the lasers on the sharks",
      "Practise laugh in the shower",
      "Remove the big red self-destruct button",
      "Reinstall the button, it tied the room together",
    ],
  },
  {
    id: "goose-shopping",
    title: "Shopping list found inside a goose",
    items: [
      "Bread",
      "More bread",
      "A bell, stolen",
      "Somebody's left shoe",
      "Revenge (family size)",
    ],
  },
  {
    id: "ghost-self-care",
    title: "Ghost's self-care routine",
    items: [
      "Iron the good sheet",
      "Ten minutes of mindful moaning",
      "Walk through a wall, not around it",
      "Moisturise (symbolically)",
      'Text my ex "boo"',
    ],
  },
  {
    id: "office-party",
    title: "Office party emergency kit",
    items: [
      "Cake shaped like a spreadsheet",
      "Spreadsheet shaped like a cake",
      "Laminated list of safe conversation topics",
      "Backup Kevin",
      "Smoke bomb, for leaving politely",
    ],
  },
];
