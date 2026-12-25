import { readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";

const lastWritten = new Map<string, string>();

export async function writeFromEditor(file: string, content: string) {
  lastWritten.set(file, content);
  await writeFile(file, content);
}

export function isWrittenByEditor(file: string) {
  const content = lastWritten.get(file);
  return content !== undefined && content === readFileSync(file, "utf8");
}
