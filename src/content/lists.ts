export interface ListContent {
  /** Stable and unique: game state refers to lists by id. */
  readonly id: string;
  readonly title: string;
  /**
   * The items of each page, at least one page with one item. Lists are dealt with some of their
   * first pages, so the last ones are only seen later in the game.
   */
  readonly pages: readonly (readonly string[])[];
}

export const LISTS: readonly ListContent[] = [
  {
    id: "normal-dinner",
    title: "Groceries for a perfectly normal dinner",
    pages: [
      [
        "One (1) spaghetto",
        "Milk, but from a cow I'd get along with",
        "Boneless water",
        "400 lemons (no follow-up questions)",
        "A baguette long enough to settle the argument",
      ],
      [
        "Salt, but emotionally",
        "Eggs (ask the hen's lawyer first)",
        "Soup, sliced",
        "A second spaghetto, in case the first gets lonely",
        "Rice. Count it",
      ],
      [
        "Something green that isn't looking at me",
        "Dessert, pre-regretted",
        "Forks for the guests with hands",
        "Candles, for hiding the food",
        "A fire extinguisher, medium rare",
      ],
    ],
  },
  {
    id: "moon-base",
    title: "Supplies for my totally legal moon base",
    pages: [
      [
        "Moon-rated bubble wrap",
        'Doormat that says "Wipe your craters"',
        "Curtains (the Earth keeps staring)",
        "Cheese, in case the rumours are false",
        "Extension cord, 384,400 km",
      ],
      [
        "Flag that waves without wind",
        "Slightly heavier shoes",
        "Alibi for the missing rover",
        "A plant, for morale and oxygen",
        "Extra-long selfie stick",
      ],
      [
        "Parking permit, Sea of Tranquility",
        "Lid for the crater",
        "Night light for the dark side",
        "Welcome basket for whoever is knocking",
        "Return ticket (optional)",
      ],
    ],
  },
  {
    id: "cat-chores",
    title: "Chores, according to the cat",
    pages: [
      [
        "Knock the glass off the table",
        "Scream at the empty hallway",
        "Sit on the one important document",
        "Request door be opened. Do not use door",
        "Nap until it is time for the main nap",
      ],
      [
        "Inspect the new box. Move in",
        "Stare at the wall until they worry",
        "Bring one (1) gift, partially alive",
        "Reject the expensive bed",
        "Sprint at 3 a.m. for legal reasons",
      ],
      [
        "Type an email with my whole body",
        "Forget how the cat flap works",
        "Supervise the human's shower",
        "Sharpen claws on the good sofa",
        "Forgive no one",
      ],
    ],
  },
  {
    id: "wizard-hardware",
    title: "Wizard's trip to the hardware store",
    pages: [
      [
        "Staff, 6 ft, pre-gnarled",
        "WD-40 for the dungeon door",
        "Cauldron descaler",
        "Beard-safe safety goggles",
        "Return the cursed ladder (it only goes down)",
      ],
      [
        "Hinges for the talking door (quiet ones)",
        "Paint, invisible, two tins",
        "Left-handed wand holster",
        "Duct tape, for the prophecy",
        "Goblin-proof padlock",
      ],
      [
        "Refund for the self-assembling shelf",
        "Moon-powered torch",
        "Bucket that remembers",
        "Sandpaper for smoothing out curses",
        "Apologise to the frog at the till",
      ],
    ],
  },
  {
    id: "weekend-1346",
    title: "Things to pack for a weekend in 1346",
    pages: [
      [
        "Hand sanitizer. All of it",
        "Phone charger (be optimistic)",
        "A turnip, for currency",
        "Convincing explanation for my trousers",
        "Leave the rats where they are",
      ],
      [
        "Soap, and a way to explain soap",
        "Comfortable shoes, historically inaccurate",
        "Antibiotics, hidden in a cheese",
        "A hat that says peasant, but fun",
        "Small talk about the harvest",
      ],
      [
        "Potato. Tell nobody where it came from",
        "Umbrella, may be tried as a witch",
        "Leech repellent",
        "A map without the dragons drawn over my hotel",
        "Leave before 1347",
      ],
    ],
  },
  {
    id: "dragon-home",
    title: "Dragon's home improvement plan",
    pages: [
      [
        "Re-fluff the gold pile",
        "Replace smoke detector (again)",
        "Install knight-sized cat flap",
        "Descale bathtub, then self",
        "Get the princess's Wi-Fi password",
      ],
      [
        "Vacuum the knights out of the carpet",
        "Fireproof the fireproof curtains",
        "Taller ceiling, or shorter neck",
        "New doorbell (the old one screamed)",
        "Count the coins. Count them again",
      ],
      [
        "Put coasters under the treasure chests",
        "Wash scales, delicate cycle",
        "Soundproof the lair for the neighbours",
        "Hang the portrait of my best village",
        "Book a chimney sweep, then dinner",
      ],
    ],
  },
  {
    id: "villain-monday",
    title: "Villain's Monday to-do list",
    pages: [
      [
        "Feed the sharks",
        "Recharge the lasers on the sharks",
        "Practise laugh in the shower",
        "Remove the big red self-destruct button",
        "Reinstall the button, it tied the room together",
      ],
      [
        "Water the carnivorous plants",
        "Approve the henchmen's holidays",
        "Shorten the monologue to 40 minutes",
        "Find out who keeps labelling the traps",
        "Swivel chair: oil, then swivel",
      ],
      [
        "Return the moon",
        "Cancel the gym, again",
        "Move the lair closer to the shops",
        "Send the hero a birthday card (ticking)",
        "Rate the week's schemes, out of ten",
      ],
    ],
  },
  {
    id: "goose-shopping",
    title: "Shopping list found inside a goose",
    pages: [
      ["Bread", "More bread", "A bell, stolen", "Somebody's left shoe", "Revenge (family size)"],
      [
        "Bread, but someone else's",
        "A lake, unattended",
        "Tiny knife",
        "Spare honk",
        "Directions to the bus driver's house",
      ],
      [
        "The other shoe",
        "A lawyer who also fears me",
        "Garden, to be ruined",
        "Bigger knife",
        "Peace (cancelled)",
      ],
    ],
  },
  {
    id: "ghost-self-care",
    title: "Ghost's self-care routine",
    pages: [
      [
        "Iron the good sheet",
        "Ten minutes of mindful moaning",
        "Walk through a wall, not around it",
        "Moisturise (symbolically)",
        'Text my ex "boo"',
      ],
      [
        "Rattle chains, but gently",
        "Cold bath, for everyone in the room",
        "Compliment the mirror. It can't see me",
        "Say no to extra hauntings",
        "Float for thirty minutes a day",
      ],
      [
        "Write in the journal, and in theirs",
        "Let go of the past (due 1804)",
        "Knock three times, just for me",
        "Try the attic, for a change of scene",
        "Rest in peace, or at least in the cupboard",
      ],
    ],
  },
  {
    id: "office-party",
    title: "Office party emergency kit",
    pages: [
      [
        "Cake shaped like a spreadsheet",
        "Spreadsheet shaped like a cake",
        "Laminated list of safe conversation topics",
        "Backup Kevin",
        "Smoke bomb, for leaving politely",
      ],
      [
        "Balloons, pre-approved by Finance",
        "A chair to hold while standing alone",
        "Name tags with other people's names",
        "Karaoke machine without a plug",
        "Exit map, laminated",
      ],
      [
        "Vegan cake for the printer",
        "Minutes of the fun",
        "Replacement for the backup Kevin",
        "Photo evidence that I smiled",
        "A meeting about the party, as dessert",
      ],
    ],
  },
];
