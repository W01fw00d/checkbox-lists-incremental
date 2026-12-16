# checkbox-lists-incremental

An incremental game about checking off absurd lists.

## Commands

```sh
npm install
npm run dev      # play locally, with live reload
npm test         # game logic tests
npm run test:e2e # browser tests of the built game, needs Google Chrome
npm run build    # type-check and build to dist/
npm run format   # Prettier
```

## Architecture

State flows one way: a click or a loop step changes the state through `Game`, then the view draws it.

| Path           | Responsibility                                                   |
| -------------- | ---------------------------------------------------------------- |
| `src/content/` | Lists and upgrades, as plain data                                |
| `src/core/`    | State and rules. Never uses the DOM, so it is tested without one |
| `src/loop.ts`  | Central loop: advances the game in fixed steps, then renders     |
| `src/ui/`      | Draws the state and reports clicks. Never changes the state      |
| `src/main.ts`  | Connects the parts                                               |

Each file in `src/ui/` imports the CSS file of the same name. Styles shared by the whole page are in `base.css`.

### Where auto-clickers fit

- State: an array of cursors in `GameState`, each with a target item **index** and its progress.
- Logic: one more system called from `Game.tick`. It clicks through `checkItem`, like the player does.
- View: turns each cursor's target and progress into a position on screen. Pixels stay out of `core`.
