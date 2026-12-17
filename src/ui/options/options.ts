import { getElement } from "../dom";
import "./options.css";

/** Calls onDeleteSave once the player confirms it in the dialog. */
export function setUpOptions(onDeleteSave: () => void): void {
  const dialog = getElement("delete-dialog") as HTMLDialogElement;
  getElement("delete-save").addEventListener("click", () => dialog.showModal());
  // Both buttons in the dialog also close it, as does Escape.
  getElement("confirm-delete").addEventListener("click", onDeleteSave);
}
