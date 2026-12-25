export interface QuoteContent {
  /** Stable and unique: game state refers to quotes by id. */
  readonly id: string;
  readonly text: string;
}

/** A sample story, in order. Each quote also has to work alone, as they are found in any order. */
export const QUOTES: readonly QuoteContent[] = [
  { id: "first-day", text: "First day at the Department of Lists. The chair is still warm." },
  { id: "predecessor", text: "My predecessor left in a hurry. They left their shoes, too." },
  {
    id: "simple-job",
    text: "The job is simple: check the boxes. Nobody has said what is in them.",
  },
  { id: "coffee", text: "The coffee is free. The cups have names on them. None are mine yet." },
  { id: "colleagues", text: "I have forty colleagues. I have only ever seen them from behind." },
  { id: "good-numbers", text: "My manager says my numbers are good. She was whispering them." },
  { id: "goose", text: "Today's list was found inside a goose. The goose had asked for me." },
  {
    id: "handwriting",
    text: "The lists are handwritten. It took me a week to recognise the hand.",
  },
  { id: "tomorrow", text: "I found a shopping list dated tomorrow. I was out of milk tomorrow." },
  { id: "window", text: "They gave me an office with a window. It looks into the same office." },
  { id: "unchecked", text: "I left one box empty, to see what would happen. Greg happened." },
  { id: "who-is-greg", text: "Nobody remembers hiring Greg. Everybody remembers his birthday." },
  {
    id: "breathing",
    text: "At night the filing cabinets breathe out. I have never heard them in.",
  },
  { id: "resign", text: "I wrote a resignation letter. It came back with three boxes to check." },
  { id: "mother", text: "My mother called. She read me the list in her kitchen. I was item four." },
  { id: "stairs", text: "I took the stairs down to leave. It has been nine days of stairs." },
  { id: "shoes", text: "There is a room full of shoes. Mine were already there, still warm." },
  { id: "the-box", text: "I know what is in the boxes now. It is very small and very patient." },
  { id: "every-check", text: "Every check lets one of them out. You have been so helpful." },
  { id: "your-turn", text: "The chair is warm. It's your first day. Please, check the boxes." },
];
