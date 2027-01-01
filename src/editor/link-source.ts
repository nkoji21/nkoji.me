import { Extension } from "@tiptap/core";
import { redo, undo } from "@tiptap/pm/history";
import type { Mark, ResolvedPos } from "@tiptap/pm/model";
import {
  type EditorState,
  Plugin,
  PluginKey,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

import { type HistoryCommand, toHistoryCommand } from "./history";
import { toHref } from "./link-markdown";

type UrlField = HTMLTextAreaElement;
type OpenLink = { from: number; to: number; mark: Mark };

const openLinks = new PluginKey<OpenLink | null>("linkSource");

const getOpenLink = (state: EditorState) => openLinks.getState(state) ?? null;

function linksAround($position: ResolvedPos) {
  const links: OpenLink[] = [];
  const start = $position.start();
  $position.parent.forEach((node, offset) => {
    const mark = node.marks.find(({ type }) => type.name === "link");
    if (!mark) return;
    const from = start + offset;
    const to = from + node.nodeSize;
    const previous = links.at(-1);
    if (previous?.to === from && previous.mark.eq(mark)) previous.to = to;
    else links.push({ from, to, mark });
  });
  return links;
}

function staysInside(
  transaction: Transaction,
  previous: EditorState,
  state: EditorState,
) {
  if (transaction.getMeta("pointer")) return false;
  if (!state.selection.empty || transaction.docChanged) return true;
  return Math.abs(state.selection.head - previous.selection.head) <= 1;
}

function nextOpenLink(
  transaction: Transaction,
  open: OpenLink | null,
  previous: EditorState,
  state: EditorState,
): OpenLink | null {
  const request = transaction.getMeta(openLinks);
  if (request === "close") return null;
  if (!transaction.docChanged && !transaction.selectionSet) return open;
  if (!open && !transaction.selectionSet) return null;
  const { selection } = state;
  if (!(selection instanceof TextSelection)) return null;

  const { $from, from, to, empty } = selection;
  const links = linksAround($from);
  const entered = links.find((link) => link.from < from && from < link.to);
  if (empty && entered) return entered;
  if (!open) return null;

  const openFrom = transaction.mapping.map(open.from, -1);
  const openTo = transaction.mapping.map(open.to, 1);
  const current = links.find(
    (link) => link.from < openTo && openFrom < link.to,
  );
  if (!current || from < current.from || current.to < to) return null;
  const isKept =
    request === "keep" || staysInside(transaction, previous, state);
  return isKept ? current : null;
}

function keepTypingInside(state: EditorState) {
  const open = getOpenLink(state);
  const { empty, head } = state.selection;
  if (!open || !empty || (head !== open.from && head !== open.to)) return null;
  if (open.mark.isInSet(state.storedMarks ?? [])) return null;
  return state.tr.addStoredMark(open.mark);
}

function moveToText(
  view: EditorView,
  position: number,
  request: "keep" | "close",
) {
  view.focus();
  if (!getOpenLink(view.state)) return;
  view.dispatch(
    view.state.tr
      .setSelection(TextSelection.create(view.state.doc, position))
      .setMeta(openLinks, request)
      .scrollIntoView(),
  );
}

function leaveLink(view: EditorView) {
  const open = getOpenLink(view.state);
  if (open) moveToText(view, open.to, "close");
}

function returnToLabel(view: EditorView) {
  const open = getOpenLink(view.state);
  if (open) moveToText(view, open.to, "keep");
}

function applyUrl(view: EditorView, text: string) {
  const open = getOpenLink(view.state);
  if (!open) return;
  const { from, to, mark } = open;
  const { tr } = view.state;
  if (!text.trim()) {
    view.dispatch(tr.removeMark(from, to, mark.type));
    return;
  }
  const href = toHref(text);
  if (!href || href === mark.attrs.href) return;
  const changed = mark.type.create({ ...mark.attrs, href });
  view.dispatch(tr.addMark(from, to, changed).setMeta(openLinks, "keep"));
}

function isLeavingEditor(view: EditorView, { relatedTarget }: FocusEvent) {
  const isStillInside =
    relatedTarget instanceof Node && view.dom.contains(relatedTarget);
  return document.hasFocus() && !isStillInside;
}

function caretEdges({ value, selectionStart, selectionEnd }: UrlField) {
  const isCaret = selectionStart === selectionEnd;
  return {
    isAtStart: isCaret && selectionStart === 0,
    isAtEnd: isCaret && selectionEnd === value.length,
  };
}

function travel(view: EditorView, field: UrlField, command: HistoryCommand) {
  const href = getOpenLink(view.state)?.mark.attrs.href;
  const isEdited = field.value !== href;
  if (isEdited) field.value = href;
  if (isEdited && command === "undo") return;
  view.focus();
  const run = command === "undo" ? undo : redo;
  run(view.state, view.dispatch);
}

function handleFieldKey(
  view: EditorView,
  field: UrlField,
  event: KeyboardEvent,
) {
  if (event.isComposing) return;
  const history = toHistoryCommand(event);
  const { isAtStart, isAtEnd } = caretEdges(field);
  const isPlain = !event.shiftKey && !event.metaKey && !event.altKey;
  const { key } = event;
  const goesBack = isPlain && (key === "ArrowLeft" || key === "ArrowUp");
  const goesOut = isPlain && (key === "ArrowRight" || key === "ArrowDown");

  if (history) {
    travel(view, field, history);
  } else if (key === "Enter" || key === "Escape" || (goesOut && isAtEnd)) {
    leaveLink(view);
  } else if ((goesBack && isAtStart) || (key === "Backspace" && !field.value)) {
    returnToLabel(view);
  } else {
    return;
  }
  event.preventDefault();
}

function createUrlField(view: EditorView, href: string) {
  const field = document.createElement("textarea");
  field.rows = 1;
  field.spellcheck = false;
  field.className = "link-source-url";
  field.setAttribute("aria-label", "リンク先の URL");
  field.value = href;
  field.addEventListener("keydown", (event) =>
    handleFieldKey(view, field, event),
  );
  field.addEventListener("blur", (event) => {
    if (!document.hasFocus()) return;
    applyUrl(view, field.value);
    field.value = href;
    if (isLeavingEditor(view, event)) closeLink(view);
  });
  return field;
}

function focusUrlField(field: UrlField, offset: number) {
  field.focus();
  field.setSelectionRange(offset, offset);
}

function createUrlPreview(field: UrlField) {
  const preview = document.createElement("span");
  preview.className = "link-source-preview";
  preview.ariaHidden = "true";
  preview.textContent = field.value;
  preview.addEventListener("mousedown", (event) => {
    event.preventDefault();
    const { clientX, clientY } = event;
    const caret = document.caretPositionFromPoint?.(clientX, clientY);
    const isOnText = caret?.offsetNode === preview.firstChild;
    focusUrlField(field, isOnText ? caret.offset : field.value.length);
  });
  return preview;
}

function closeLink(view: EditorView) {
  if (!getOpenLink(view.state)) return;
  view.dispatch(view.state.tr.setMeta(openLinks, "close"));
}

function renderOpening() {
  const opening = document.createElement("span");
  opening.textContent = "[";
  return opening;
}

function renderDestination(view: EditorView, { attrs }: Mark) {
  const destination = document.createElement("span");
  const title = attrs.title ? ` "${attrs.title}"` : "";
  const url = document.createElement("span");
  url.className = "link-source-destination";
  url.append("(");
  const field = createUrlField(view, attrs.href);
  url.appendChild(createUrlPreview(field));
  url.appendChild(field);
  url.append(`${title})`);
  destination.append("]");
  destination.appendChild(url);
  return destination;
}

const isInDestination = ({ target }: Event) =>
  target instanceof Element &&
  target.closest(".link-source-destination") !== null;

function renderLinkWithoutHref({ attrs }: Mark) {
  const dom = document.createElement("a");
  dom.dataset.href = attrs.href;
  if (attrs.title) dom.title = attrs.title;
  return { dom };
}

function decorate(state: EditorState) {
  const open = getOpenLink(state);
  if (!open) return DecorationSet.empty;
  return DecorationSet.create(state.doc, [
    Decoration.widget(open.from, renderOpening, {
      side: -1,
      key: "link-opening",
      marks: [],
    }),
    Decoration.inline(open.from, open.to, { class: "link-source-label" }),
    Decoration.widget(open.to, (view) => renderDestination(view, open.mark), {
      side: 1,
      key: `link-destination-${open.from}-${open.mark.attrs.href}`,
      marks: [],
      ignoreSelection: true,
      stopEvent: isInDestination,
    }),
  ]);
}

function enterUrlField(view: EditorView) {
  const field = view.dom.querySelector<UrlField>(".link-source-url");
  if (!field) return false;
  focusUrlField(field, 0);
  return true;
}

export const linkSourcePlugin = () =>
  new Plugin<OpenLink | null>({
    key: openLinks,
    state: { init: () => null, apply: nextOpenLink },
    appendTransaction(transactions, _previous, state) {
      const isComposing = transactions.some(
        (transaction) => transaction.getMeta("composition") !== undefined,
      );
      return isComposing ? null : keepTypingInside(state);
    },
    props: {
      decorations: decorate,
      markViews: { link: renderLinkWithoutHref },
      handleTextInput(view, from, to, text, createTransaction) {
        const open = getOpenLink(view.state);
        if (!open || !view.composing) return false;
        if (from < open.from || open.to < to) return false;
        view.dispatch(
          createTransaction().addMark(from, from + text.length, open.mark),
        );
        return true;
      },
      handleKeyDown(view, event) {
        const open = getOpenLink(view.state);
        if (!open || event.isComposing) return false;
        if (event.key === "Escape") {
          leaveLink(view);
          return true;
        }
        const { empty, head } = view.state.selection;
        const isPlain = !event.shiftKey && !event.metaKey && !event.altKey;
        const isAtEnd = empty && head === open.to;
        if (event.key !== "ArrowRight" || !isPlain || !isAtEnd) return false;
        return enterUrlField(view);
      },
      handleDOMEvents: {
        compositionstart(view) {
          const transaction = keepTypingInside(view.state);
          if (transaction) view.dispatch(transaction);
          return false;
        },
        blur(view, event) {
          if (isLeavingEditor(view, event)) closeLink(view);
          return false;
        },
      },
    },
  });

export const LinkSource = Extension.create({
  name: "linkSource",
  addProseMirrorPlugins: () => [linkSourcePlugin()],
});
