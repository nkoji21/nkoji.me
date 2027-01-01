import { type Editor, mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { ArticleBody } from "@/components/blog/article-body";
import type { ArticleNode } from "@/lib/blog/article-node";

import { renderPreview } from "./api";
import { toImage } from "./blocks";
import { toHistoryCommand } from "./history";

function captionAt(editor: Editor, position: number | undefined) {
  if (position === undefined) return null;
  const node = editor.state.doc.nodeAt(position);
  return node?.type.name === ImageBlock.name ? node.attrs.alt : null;
}

function moveAfter(editor: Editor, position: number) {
  const next = editor.state.doc.nodeAt(position);
  if (next?.type.name === ImageBlock.name) {
    const element = editor.view.nodeDOM(position);
    if (element instanceof HTMLElement) element.querySelector("input")?.focus();
    return;
  }
  const chain = editor.chain();
  const isEmptyParagraph = next?.isTextblock && next.childCount === 0;
  if (!isEmptyParagraph) {
    chain.insertContentAt(position, { type: "paragraph" });
  }
  chain
    .setTextSelection(position + 1)
    .scrollIntoView()
    .run();
  editor.view.focus();
}

const DROP_EVENT = /^(?:drop|dragover|dragenter)$/;

function isHandledInside({ event }: { event: Event }) {
  if (DROP_EVENT.test(event.type)) return false;
  return (
    event.target instanceof HTMLInputElement || event.type.startsWith("key")
  );
}

function allowTextSelection({ currentTarget }: PointerEvent<HTMLElement>) {
  const block = currentTarget.closest<HTMLElement>("[draggable=true]");
  if (!block) return;
  block.draggable = false;
  window.addEventListener("pointerup", () => (block.draggable = true), {
    once: true,
  });
}

function ImageBlockView({
  node,
  editor,
  getPos,
  selected,
  updateAttributes,
}: NodeViewProps) {
  const { src, alt, startsFocused } = node.attrs;
  const [draft, setDraft] = useState<string | null>(null);
  const [nodes, setNodes] = useState<ArticleNode[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isCurrent = true;
    renderPreview(toImage(src, "")).then((preview) => {
      if (isCurrent) setNodes(preview.nodes);
    });
    return () => {
      isCurrent = false;
    };
  }, [src]);

  useEffect(() => {
    if (startsFocused) inputRef.current?.focus();
  }, [startsFocused]);

  function keepCaptionVisible() {
    const input = inputRef.current;
    if (document.activeElement !== input) return;
    input?.scrollIntoView({ block: "nearest" });
  }

  function select() {
    const position = getPos();
    if (position === undefined) return;
    editor.commands.setNodeSelection(position);
    editor.view.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const command = toHistoryCommand(event);
    if (command) {
      event.preventDefault();
      editor.commands[command]();
      const isRemoved = !editor.view.dom.contains(inputRef.current);
      if (isRemoved) editor.commands.focus();
      else setDraft(captionAt(editor, getPos()));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const position = getPos();
      if (position !== undefined) moveAfter(editor, position + node.nodeSize);
    } else if (event.key === "Escape") {
      select();
    }
  }

  return (
    <NodeViewWrapper contentEditable={false}>
      <div
        className={`relative ${selected ? "rounded-xl outline-2 outline-accent" : ""}`}
      >
        <div inert onLoadCapture={keepCaptionVisible}>
          <ArticleBody nodes={nodes} />
        </div>
        <button
          type="button"
          onClick={select}
          aria-label={alt ? `画像「${alt}」を選ぶ` : "画像を選ぶ"}
          className="absolute inset-0 size-full cursor-grab rounded-xl active:cursor-grabbing"
        />
      </div>
      <input
        ref={inputRef}
        value={draft ?? alt}
        aria-label="画像のキャプション"
        placeholder="キャプションを書く"
        onPointerDown={allowTextSelection}
        onFocus={() => setDraft(alt)}
        onBlur={() => setDraft(null)}
        onChange={(event) => {
          setDraft(event.target.value);
          updateAttributes({ alt: event.target.value, startsFocused: false });
        }}
        onKeyDown={handleKeyDown}
        className="mt-1 block min-h-11 w-full scroll-mb-64 rounded-xl bg-transparent px-3 text-center text-xs text-foreground caret-foreground-strong! outline-none selection:bg-[Highlight]! focus:bg-surface focus-visible:outline-2 focus-visible:outline-accent md:scroll-mb-32"
      />
    </NodeViewWrapper>
  );
}

export const ImageBlock = Node.create({
  name: "imageBlock",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({
    src: { default: "" },
    alt: { default: "" },
    startsFocused: { default: false, rendered: false },
  }),
  parseHTML: () => [{ tag: "div[data-image-block]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-image-block": "" }),
  ],
  addNodeView: () =>
    ReactNodeViewRenderer(ImageBlockView, { stopEvent: isHandledInside }),
  renderMarkdown: (node) => toImage(node.attrs?.src, node.attrs?.alt),
});
