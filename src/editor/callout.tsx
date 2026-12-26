import { Node } from "@tiptap/core";
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";

import { CALLOUT_LABELS } from "@/lib/blog/callout";

import { toCallout } from "./blocks";

function CalloutView({
  node,
  editor,
  getPos,
  updateAttributes,
}: NodeViewProps) {
  const { name } = node.attrs;

  function changeName(value: string) {
    updateAttributes({ name: value });
    const position = getPos();
    if (position === undefined) return;
    editor.commands.focus(position + 2, { scrollIntoView: false });
  }

  return (
    <NodeViewWrapper as="aside" className={`callout callout-${name}`}>
      <select
        value={name}
        contentEditable={false}
        aria-label="囲みの種類"
        onChange={(event) => changeName(event.target.value)}
        className="callout-label -my-3 -ml-1 block min-h-11 cursor-pointer bg-transparent"
      >
        {Object.entries(CALLOUT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <NodeViewContent className="[&>div>*+*]:mt-3" />
    </NodeViewWrapper>
  );
}

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes: () => ({ name: { default: "info" } }),
  parseHTML: () => [{ tag: "aside[data-callout]" }],
  renderHTML: () => ["aside", { "data-callout": "" }, 0],
  addNodeView: () => ReactNodeViewRenderer(CalloutView),
  renderMarkdown: (node, { renderChildren }) =>
    toCallout(node.attrs?.name, renderChildren(node.content ?? [], "\n\n")),
});
