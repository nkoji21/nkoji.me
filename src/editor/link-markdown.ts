import { Extension } from "@tiptap/core";
import { isAllowedUri } from "@tiptap/extension-link";
import type { MarkType, ResolvedPos } from "@tiptap/pm/model";
import { type EditorState, Plugin } from "@tiptap/pm/state";

const LINK = /\[([^[\]]+)\]\(((?:[^\s()]|\([^\s()]*\))+)\)/g;
const ATOM = "\ufffc";

function hasBalancedParentheses(text: string) {
  let depth = 0;
  for (const character of text) {
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

export function toHref(text: string) {
  const href = text.trim().replace(/\s/g, "%20");
  if (!href || !isAllowedUri(href)) return null;
  if (hasBalancedParentheses(href)) return href;
  return href.replaceAll("(", "%28").replaceAll(")", "%29");
}

function findLinkSource({ parent, parentOffset }: ResolvedPos) {
  const text = parent.textBetween(0, parent.content.size, undefined, ATOM);
  for (const match of text.matchAll(LINK)) {
    const [source, label, url] = match;
    const end = match.index + source.length;
    const isTouched = match.index <= parentOffset && parentOffset <= end;
    const isEscaped = /[!\\]$/.test(text.slice(0, match.index));
    const href = toHref(url);
    if (isTouched && !isEscaped && label.trim() && href) {
      return { start: match.index, end, label, href };
    }
  }
  return null;
}

function hasCode({ doc, schema }: EditorState, from: number, to: number) {
  const { code } = schema.marks;
  return code ? doc.rangeHasMark(from, to, code) : false;
}

export function completeLink(state: EditorState, type: MarkType) {
  const { $from, empty } = state.selection;
  if (!empty || !$from.parent.isTextblock) return null;
  const source = findLinkSource($from);
  if (!source) return null;
  const from = $from.start() + source.start;
  const to = $from.start() + source.end;
  if (hasCode(state, from, to)) return null;
  const labelEnd = from + source.label.length;
  return state.tr
    .delete(from + 1 + source.label.length, to)
    .delete(from, from + 1)
    .removeMark(from, labelEnd, type)
    .addMark(from, labelEnd, type.create({ href: source.href }))
    .removeStoredMark(type);
}

export const completePastedLink = () =>
  new Plugin({
    appendTransaction(transactions, _previous, state) {
      const isPaste = transactions.some(
        (transaction) => transaction.getMeta("uiEvent") === "paste",
      );
      return isPaste ? completeLink(state, state.schema.marks.link) : null;
    },
  });

export const PastedLink = Extension.create({
  name: "pastedLink",
  addProseMirrorPlugins: () => [completePastedLink()],
});
