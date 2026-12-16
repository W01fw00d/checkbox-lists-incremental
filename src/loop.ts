export const STEP_MS = 50;

/**
 * Turns elapsed real time into fixed-size steps. Game
 * speed is then independent of frame rate, and a slow frame or a background tab
 * is caught up rather than lost.
 */
export function createStepper(update: (dtMs: number) => void): (elapsedMs: number) => void {
  let pendingMs = 0;
  return (elapsedMs) => {
    pendingMs += elapsedMs;
    while (pendingMs >= STEP_MS) {
      pendingMs -= STEP_MS;
      update(STEP_MS);
    }
  };
}

export function startLoop(update: (dtMs: number) => void, render: () => void): void {
  const advance = createStepper(update);
  let last = performance.now();

  const frame = () => {
    const now = performance.now();
    advance(now - last);
    last = now;
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
