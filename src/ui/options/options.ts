import type { Ability } from "../../content";
import type { GameState } from "../../core";
import { getElement } from "../dom";
import "./options.css";

export interface OptionsHandlers {
  readonly onMiceLeaveTyposChange: (leave: boolean) => void;
  /** Called once the player confirms it in the dialog. */
  readonly onDeleteSave: () => void;
}

/** Returns a function that updates the options to match the state. */
export function createOptions({
  onMiceLeaveTyposChange,
  onDeleteSave,
}: OptionsHandlers): (state: Readonly<GameState>, abilities: ReadonlySet<Ability>) => void {
  const dialog = getElement("delete-dialog") as HTMLDialogElement;
  getElement("delete-save").addEventListener("click", () => dialog.showModal());
  // Both buttons in the dialog also close it, as does Escape.
  getElement("confirm-delete").addEventListener("click", onDeleteSave);

  const miceEl = getElement("mice-options");
  const leaveTypos = getElement("mice-leave-typos") as HTMLInputElement;
  leaveTypos.addEventListener("change", () => onMiceLeaveTyposChange(leaveTypos.checked));

  return ({ miceLeaveTypos }, abilities) => {
    miceEl.hidden = !abilities.has("careful-mice");
    if (leaveTypos.checked !== miceLeaveTypos) leaveTypos.checked = miceLeaveTypos;
  };
}
