import { type Editor, mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import {
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { ArticleBody } from "@/components/blog/article-body";
import type { ArticleNode } from "@/lib/blog/article-node";

import { renderPreview } from "./api";

type HistoryCommand = "undo" | "redo";

function toHistoryCommand(event: KeyboardEvent): HistoryCommand | null {
  if (!event.metaKey && !event.ctrlKey) return null;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  return key === "y" ? "redo" : null;
}

function sourceAt(editor: Editor, position: number | undefined) {
  if (position === undefined) return null;
  const node = editor.state.doc.nodeAt(position);
  return node?.type.name === SourceBlock.name ? node.attrs.source : null;
}

function SourceBlockView({
  node,
  editor,
  getPos,
  selected,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const source: string = node.attrs.source;
  const startsOpen: boolean = node.attrs.startsOpen;
  const [draft, setDraft] = useState<string | null>(startsOpen ? source : null);
  const [nodes, setNodes] = useState<ArticleNode[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let isCurrent = true;
    renderPreview(source).then((preview) => {
      if (isCurrent) setNodes(preview.nodes);
    });
    return () => {
      isCurrent = false;
    };
  }, [source]);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (draft === null || !textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [draft]);

  const isEditing = draft !== null;
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!isEditing || !textarea) return;
    textarea.focus();
    const blankLine = textarea.value.indexOf("\n\n") + 1;
    if (startsOpen && blankLine > 0) {
      textarea.setSelectionRange(blankLine, blankLine);
    }
  }, [isEditing, startsOpen]);

  function close() {
    if (draft === "") deleteNode();
    else setDraft(null);
  }

  function select() {
    const position = getPos();
    if (position !== undefined) editor.commands.setNodeSelection(position);
  }

  function open() {
    select();
    setDraft(source);
  }

  function travel(command: HistoryCommand) {
    editor.commands[command]();
    const isRemoved = !editor.view.dom.contains(textareaRef.current);
    if (isRemoved) editor.commands.focus();
    else setDraft(sourceAt(editor, getPos()));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    const command = toHistoryCommand(event);
    if (command) {
      event.preventDefault();
      travel(command);
    } else if (event.key === "Escape") {
      setDraft(null);
      select();
      editor.view.focus();
    } else if (event.key === "Backspace" && draft === "") {
      event.preventDefault();
      deleteNode();
      editor.commands.focus();
    }
  }

  if (draft !== null) {
    return (
      <NodeViewWrapper contentEditable={false}>
        <textarea
          ref={textareaRef}
          value={draft}
          spellCheck={false}
          aria-label="Markdown"
          onChange={(event) => {
            setDraft(event.target.value);
            updateAttributes({ source: event.target.value, startsOpen: false });
          }}
          onBlur={close}
          onKeyDown={handleKeyDown}
          className="block w-full resize-none overflow-hidden rounded-xl border border-accent bg-surface p-4 font-mono text-sm text-foreground-strong caret-foreground-strong! outline-none selection:bg-[Highlight]!"
        />
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper contentEditable={false} className="relative">
      <div
        onClickCapture={(event) => {
          event.preventDefault();
          event.stopPropagation();
          open();
        }}
        className={`cursor-text ${selected ? "rounded-xl outline-2 outline-accent" : ""}`}
      >
        <ArticleBody nodes={nodes} />
      </div>
      <button
        type="button"
        onClick={open}
        className="pointer-events-none absolute top-2 left-2 min-h-11 rounded-xl bg-foreground-strong px-4 text-xs font-bold text-background opacity-0 focus-visible:opacity-100"
      >
        Markdown を編集
      </button>
    </NodeViewWrapper>
  );
}

export const SourceBlock = Node.create({
  name: "sourceBlock",
  group: "block",
  atom: true,
  addAttributes: () => ({
    source: { default: "" },
    startsOpen: { default: false, rendered: false },
  }),
  parseHTML: () => [{ tag: "div[data-source-block]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-source-block": "" }),
  ],
  addNodeView: () => ReactNodeViewRenderer(SourceBlockView),
  renderMarkdown: (node) => node.attrs?.source ?? "",
});
