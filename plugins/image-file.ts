import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const READABLE_NAME = /^[\w\s.-]*[a-z][\w\s.-]*$/i;
const AUTOMATIC_NAME = /^(?:image$|screenshot)/i;

export function toReadableName(original: string) {
  const { name } = path.parse(original);
  if (!READABLE_NAME.test(name) || AUTOMATIC_NAME.test(name)) return null;
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function claimFile(file: string, content: Uint8Array) {
  try {
    await writeFile(file, content, { flag: "wx" });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    return (await readFile(file)).equals(content);
  }
}

export async function writeImage(
  directory: string,
  original: string,
  content: Uint8Array,
) {
  await mkdir(directory, { recursive: true });
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 10);
  const readable = toReadableName(original);
  const candidates = readable ? [readable, `${readable}-${hash}`] : [hash];
  for (const name of candidates) {
    const fileName = `${name}.webp`;
    if (await claimFile(path.join(directory, fileName), content)) {
      return fileName;
    }
  }
  throw new Error(`${original} と同じ名前の画像があります`);
}
