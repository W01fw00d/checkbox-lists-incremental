import { expect, it, vi } from "vitest";
import { createStepper, STEP_MS } from "./loop";

it("carries leftover time between frames and catches up after a long gap", () => {
  const update = vi.fn();
  const advance = createStepper(update);

  advance(STEP_MS * 0.5);
  expect(update).not.toHaveBeenCalled();
  advance(STEP_MS * 0.5);
  expect(update).toHaveBeenCalledTimes(1);
  expect(update, "seen by the player").toHaveBeenLastCalledWith(STEP_MS, false);
  advance(STEP_MS * 100);
  expect(update).toHaveBeenCalledTimes(101);
  expect(update).toHaveBeenLastCalledWith(STEP_MS, true);
});
