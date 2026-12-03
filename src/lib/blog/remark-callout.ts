import type { Paragraph, Parent, Root, Text } from "mdast";
import type { Directives } from "mdast-util-directive";
import { SKIP, visit } from "unist-util-visit";

/** 元の Markdown を読むためだけに使うので、vfile の型は持ち込まない */
type SourceFile = { value: unknown };

/**
 * 囲みの種類と、囲みの上に出す見出し。
 * 名前と 3 段階は Qiita の :::note info / warn / alert から借りている。
 */
const CALLOUT_LABELS = {
  info: "補足",
  warn: "注意",
  alert: "警告",
} as const;

type CalloutName = keyof typeof CALLOUT_LABELS;

function isCalloutName(name: string): name is CalloutName {
  return Object.hasOwn(CALLOUT_LABELS, name);
}

/**
 * :::info / :::warn / :::alert で囲んだ部分を、本文から外れた補足の囲みにする。
 * remark-directive より後に置くこと。
 *
 * remark-directive は本文中の「例:abc」のような書き方も directive として読んでしまう。
 * 囲みとして使わない directive は、書かれていたとおりの文字に戻す。
 * 戻すには元の Markdown が要るので、run には本文を渡すこと。
 */
export function remarkCallout() {
  return (tree: Root, file: SourceFile) => {
    visit(tree, (node, index, parent) => {
      if (!isDirective(node) || parent === undefined || index === undefined) {
        return;
      }

      // remark-quiz などが先に要素へ変えたものには触らない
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

/** directive を、元の Markdown に書かれていた文字のまま戻す */
function restore(node: Directives, file: SourceFile): Text | Paragraph {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  const value =
    typeof file.value !== "string" || start === undefined || end === undefined
      ? `:${node.name}`
      : file.value.slice(start, end);

  const text: Text = { type: "text", value };

  // 行頭の ::name や :::name は段落として出てきたので、段落に戻す
  if (node.type === "textDirective") return text;
  return { type: "paragraph", children: [text] };
}
