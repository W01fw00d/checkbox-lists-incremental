# Working on this project

See [README.md](README.md) for the commands.

## Architecture

State flows one way: a click or a loop step changes the state through `Game`, then the view draws it.

What the state alone can't tell, such as a check and a bonus earned at once, `Game` reports through `onPointsChange`.

| Path           | Responsibility                                                   |
| -------------- | ---------------------------------------------------------------- |
| `src/content/` | Lists and upgrades, as plain data                                |
| `src/core/`    | State and rules. Never uses the DOM, so it is tested without one |
| `src/loop/`    | Central loop: advances the game in fixed steps, then renders     |
| `src/ui/`      | Draws the state and reports clicks. Never changes the state      |
| `src/main.ts`  | Connects the parts                                               |

## Modules

Each folder is a module that holds everything it needs: code, styles and tests. Its `index.ts` exports what other modules may use, and they import the folder, never a file inside it:

```ts
import { createShop } from "../shop";
```

Files directly in `src/ui/` are shared: helpers, the icon, and `base.css` for page-wide styles.

## Where auto-clickers fit

- State: an array of cursors in `GameState`, each with a target item **index** and its progress.
- Logic: one more system called from `Game.tick`. It clicks through `checkItem`, like the player does.
- View: turns each cursor's target and progress into a position on screen. Pixels stay out of `core`.
