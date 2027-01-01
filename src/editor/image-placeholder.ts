import { Extension } from "@tiptap/core";
import { type EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

type Change =
  | { type: "add"; id: string; position: number; previews: string[] }
  | { type: "remove"; id: string };

const placeholders = new PluginKey<DecorationSet>("imagePlaceholder");

function renderPlaceholder(previews: string[]) {
  const element = document.createElement("div");
  element.className =
    "my-4 flex animate-pulse flex-col items-center gap-2 text-xs";
  for (const src of previews) {
    const image = document.createElement("img");
    image.src = src;
    image.alt = "";
    image.className = "max-w-[min(100%,35rem)] rounded-xl opacity-50";
    element.appendChild(image);
  }
  element.append("画像を追加しています…");
  return element;
}

const findById = (set: DecorationSet, id: string) =>
  set.find(undefined, undefined, (spec) => spec.id === id);

function applyChange(set: DecorationSet, change: Change, state: EditorState) {
  if (change.type === "remove") return set.remove(findById(set, change.id));
  const { id, position, previews } = change;
  const widget = Decoration.widget(
    position,
    () => renderPlaceholder(previews),
    { id, key: id },
  );
  return set.add(state.doc, [widget]);
}

export const ImagePlaceholder = Extension.create({
  name: "imagePlaceholder",
  addProseMirrorPlugins: () => [
    new Plugin<DecorationSet>({
      key: placeholders,
      state: {
        init: () => DecorationSet.empty,
        apply(transaction, set, _previous, state) {
          const mapped = set.map(transaction.mapping, transaction.doc);
          const change: Change | undefined = transaction.getMeta(placeholders);
          return change ? applyChange(mapped, change, state) : mapped;
        },
      },
      props: { decorations: (state) => placeholders.getState(state) },
    }),
  ],
});

export function showPlaceholder(
  view: EditorView,
  position: number,
  images: File[],
) {
  const id = crypto.randomUUID();
  const previews = images.map((image) => URL.createObjectURL(image));
  const dispatch = (change: Change) =>
    view.dispatch(view.state.tr.setMeta(placeholders, change));
  dispatch({ type: "add", id, position, previews });

  return function takePosition() {
    const set = placeholders.getState(view.state) ?? DecorationSet.empty;
    const [placeholder] = findById(set, id);
    dispatch({ type: "remove", id });
    previews.forEach((preview) => URL.revokeObjectURL(preview));
    return placeholder?.from ?? null;
  };
}
