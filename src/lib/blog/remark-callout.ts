import type { Paragraph, Parent, Root, Text } from "mdast";
import type { Directives } from "mdast-util-directive";
import { SKIP, visit } from "unist-util-visit";

type SourceFile = { value: unknown };

const CALLOUT_LABELS = {
  info: "補足",
  warn: "注意",
  alert: "警告",
} as const;

type CalloutName = keyof typeof CALLOUT_LABELS;

function isCalloutName(name: string): name is CalloutName {
  return Object.hasOwn(CALLOUT_LABELS, name);
}

export function remarkCallout() {
  return (tree: Root, file: SourceFile) => {
    visit(tree, (node, index, parent) => {
      if (!isDirective(node) || parent === undefined || index === undefined) {
        return;
      }

      if (node.data?.hName) return;

      if (node.type === "containerDirective" && isCalloutName(node.name)) {
        toCallout(node, node.name);
        return;
      }

      parent.children.splice(index, 1, restore(node, file));
      return SKIP;
    });
  };
}

function isDirective(node: { type: string }): node is Directives {
  return (
    node.type === "containerDirective" ||
    node.type === "leafDirective" ||
    node.type === "textDirective"
  );
}

function toCallout(node: Directives & Parent, name: CalloutName) {
  const label: Paragraph = {
    type: "paragraph",
    data: { hProperties: { className: ["callout-label"] } },
    children: [{ type: "text", value: CALLOUT_LABELS[name] }],
  };

  node.data = {
    hName: "aside",
    hProperties: { className: ["callout", `callout-${name}`] },
  };
  node.children.unshift(label);
}

function restore(node: Directives, file: SourceFile): Text | Paragraph {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  const value =
    typeof file.value !== "string" || start === undefined || end === undefined
      ? `:${node.name}`
      : file.value.slice(start, end);

  const text: Text = { type: "text", value };

  if (node.type === "textDirective") return text;
  return { type: "paragraph", children: [text] };
}
