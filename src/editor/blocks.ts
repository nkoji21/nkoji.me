const RICH_BLOCK = /^(?!:::|```|\||!\[|<|https?:\/\/\S+$)/;

export function splitBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  let current: string[] = [];
  let closing: string | null = null;

  const push = () => {
    if (current.length > 0) blocks.push(current.join("\n"));
    current = [];
  };

  for (const line of markdown.split("\n")) {
    if (closing) {
      current.push(line);
      if (line.trimEnd() === closing) closing = null;
      continue;
    }
    if (line.trim() === "") {
      push();
      continue;
    }
    const fence = /^(`{3,}|:{3,})\S/.exec(line) ?? /^(`{3,})$/.exec(line);
    if (fence) closing = fence[1];
    current.push(line);
  }
  push();
  return mergeLooseLists(blocks);
}

const LIST_ITEM = /^(?:[-*+]|\d+[.)]) /;
const INDENTED = /^(?: {2,}|\t)\S/;

function mergeLooseLists(blocks: string[]): string[] {
  const merged: string[] = [];
  for (const block of blocks) {
    const previous = merged.at(-1);
    if (previous && LIST_ITEM.test(previous) && INDENTED.test(block)) {
      merged[merged.length - 1] = `${previous}\n\n${block}`;
    } else {
      merged.push(block);
    }
  }
  return merged;
}

export function isRichBlock(block: string) {
  return RICH_BLOCK.test(block) && !/!\[[^\]]*\]\(/.test(block);
}

export function splitFrontmatter(file: string) {
  const match = /^---\n[\s\S]*?\n---\n+/.exec(file);
  const frontmatter = match?.[0] ?? "";
  return { frontmatter, body: file.slice(frontmatter.length) };
}

type Json = unknown;

export type SourceBlock = { source: string; nodes: Json[] };

export function restoreSource(
  nodes: Json[],
  originals: SourceBlock[],
  serialize: (node: Json) => string,
): string {
  const bySignature = new Map(
    originals.map(({ source, nodes: original }) => [
      JSON.stringify(original),
      { source, length: original.length },
    ]),
  );
  const lengths = [...new Set(originals.map((block) => block.nodes.length))]
    .filter((length) => length > 0)
    .toSorted((a, b) => b - a);

  const output: string[] = [];
  let index = 0;
  while (index < nodes.length) {
    const original = lengths
      .map((length) =>
        bySignature.get(JSON.stringify(nodes.slice(index, index + length))),
      )
      .find((candidate) => candidate !== undefined);
    if (original) {
      output.push(original.source);
      index += original.length;
    } else {
      const source = serialize(nodes[index]).trim();
      if (source) output.push(source);
      index += 1;
    }
  }
  return `${output.join("\n\n")}\n`;
}
