import { Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { ArticleBody } from "@/components/blog/article-body";
import type { ArticleNode } from "@/lib/blog/article-node";

import { renderPreview } from "./api";

function SourceBlockView({ node, updateAttributes, selected }: NodeViewProps) {
  const source: string = node.attrs.source;
  const [draft, setDraft] = useState<string | null>(source ? null : "");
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
    if (isEditing) textareaRef.current?.focus();
  }, [isEditing]);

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
            updateAttributes({ source: event.target.value });
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.nativeEvent.isComposing) {
              setDraft(null);
            }
          }}
          className="block w-full resize-none overflow-hidden rounded-xl border border-accent bg-surface p-4 font-mono text-sm text-foreground-strong outline-none"
        />
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper contentEditable={false} className="group relative">
      <div className={selected ? "rounded-xl outline-2 outline-accent" : ""}>
        <ArticleBody nodes={nodes} />
      </div>
      <button
        type="button"
        onClick={() => setDraft(source)}
        className="absolute top-2 left-2 min-h-11 rounded-xl bg-foreground-strong px-4 text-xs font-bold text-background opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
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
  addAttributes: () => ({ source: { default: "" } }),
  parseHTML: () => [{ tag: "div[data-source-block]" }],
  renderHTML: () => ["div", { "data-source-block": "" }],
  addNodeView: () => ReactNodeViewRenderer(SourceBlockView),
  renderMarkdown: (node) => node.attrs?.source ?? "",
});
