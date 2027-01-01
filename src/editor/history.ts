import type { KeyboardEvent } from "react";

export type HistoryCommand = "undo" | "redo";

export function toHistoryCommand(event: KeyboardEvent): HistoryCommand | null {
  if (!event.metaKey && !event.ctrlKey) return null;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  return key === "y" ? "redo" : null;
}
