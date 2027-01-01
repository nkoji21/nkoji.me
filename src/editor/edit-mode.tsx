import type { JSONContent } from "@tiptap/core";
import { Fragment, Slice } from "@tiptap/pm/model";
import { NodeSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";

import { loadPost, savePost, uploadImage } from "./api";
import { restoreSource, splitFrontmatter } from "./blocks";
import { Callout } from "./callout";
import {
  parseBlocks,
  parsePasted,
  richTextExtensions,
  serializeNode,
} from "./document";
import { setField } from "./frontmatter";
import { SourceBlock } from "./source-block";

const SAVE_DELAY_MS = 800;

const FIELDS = [
  { key: "title", label: "題名" },
  { key: "description", label: "説明" },
  { key: "topic", label: "トピック" },
] as const;

const toSourceBlock = (source: string, startsOpen = false): JSONContent => ({
  type: "sourceBlock",
  attrs: { source, startsOpen },
});

const TEMPLATES: { label: string; node: JSONContent }[] = [
  { label: "コード", node: toSourceBlock("```ts\n\n```", true) },
  {
    label: "囲み",
    node: { type: "callout", content: [{ type: "paragraph" }] },
  },
  {
    label: "表",
    node: toSourceBlock("| 項目 | 値 |\n| --- | --- |\n|  |  |", true),
  },
  {
    label: "クイズ",
    node: toSourceBlock(":::quiz\n\n\n- [ ] \n- [x] \n- [ ] \n\n\n:::", true),
  },
];

const BUTTON =
  "min-h-11 rounded-xl border border-line px-4 text-foreground-strong text-sm hover:bg-surface-hover";

type Fields = Record<(typeof FIELDS)[number]["key"], string>;

type LoadedPost = { content: string; revision: string };

type EditModeProps = { slug: string; fields: Fields; onClose: () => void };

export default function EditMode(props: EditModeProps) {
  const [post, setPost] = useState<LoadedPost | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadPost(props.slug).then(setPost, (reason: Error) =>
      setError(reason.message),
    );
  }, [props.slug]);

  if (error) return <p role="alert">{error}</p>;
  if (!post) return null;
  return <PostEditor {...props} post={post} />;
}

function imagesIn(data: DataTransfer | null) {
  return [...(data?.files ?? [])].filter(({ type }) =>
    type.startsWith("image/"),
  );
}

function pasteNodes(view: EditorView, nodes: JSONContent[]) {
  const content = Fragment.fromJSON(view.state.schema, nodes);
  const openStart = content.firstChild?.isTextblock ? 1 : 0;
  const openEnd = content.lastChild?.isTextblock ? 1 : 0;
  view.dispatch(
    view.state.tr
      .replaceSelection(new Slice(content, openStart, openEnd))
      .scrollIntoView()
      .setMeta("paste", true)
      .setMeta("uiEvent", "paste"),
  );
}

function PostEditor({
  slug,
  fields: initialFields,
  onClose,
  post,
}: EditModeProps & { post: LoadedPost }) {
  const [{ frontmatter: originalFrontmatter, body }] = useState(() =>
    splitFrontmatter(post.content),
  );
  const [fields, setFields] = useState(initialFields);
  const [status, setStatus] = useState("");
  const frontmatter = useRef(originalFrontmatter);
  const revision = useRef(post.revision);
  const saving = useRef<Promise<void>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const blocks = useRef<ReturnType<typeof parseBlocks>>([]);

  const insertImages = async (images: File[]) => {
    for (const image of images) {
      const { src } = await uploadImage(slug, image);
      insertBlock(toSourceBlock(`![](${src})`));
    }
  };

  const editor = useEditor({
    extensions: [...richTextExtensions, Callout, SourceBlock],
    editorProps: {
      attributes: { class: "prose outline-none", "aria-label": "本文" },
      handlePaste: (view, event) => {
        const images = imagesIn(event.clipboardData);
        if (images.length > 0) {
          insertImages(images).catch(showError);
          return true;
        }
        const nodes = pastedNodes(event.clipboardData);
        if (!nodes) return false;
        pasteNodes(view, nodes);
        return true;
      },
      handleDrop: (_view, event) => {
        const images = imagesIn(event.dataTransfer);
        if (images.length === 0) return false;
        event.preventDefault();
        insertImages(images).catch(showError);
        return true;
      },
    },
    onCreate: ({ editor: created }) => {
      if (!created.markdown) return;
      blocks.current = parseBlocks(body, created.markdown);
      created
        .chain()
        .setMeta("addToHistory", false)
        .setContent(
          {
            type: "doc",
            content: blocks.current.flatMap(({ nodes }) => nodes),
          },
          { emitUpdate: false },
        )
        .run();
      blocks.current = readBack(created.getJSON().content ?? []);
    },
    onUpdate: scheduleSave,
  });

  function pastedNodes(data: DataTransfer | null) {
    if (!data || !editor?.markdown) return null;
    return parsePasted(
      { text: data.getData("text/plain"), html: data.getData("text/html") },
      editor.markdown,
    );
  }

  function readBack(nodes: unknown[]) {
    let index = 0;
    return blocks.current.map((block) => {
      const start = index;
      index += block.nodes.length;
      return { ...block, nodes: nodes.slice(start, index) as never };
    });
  }

  function showError(error: Error) {
    setStatus(`保存できませんでした: ${error.message}`);
  }

  function insertBlock(node: JSONContent) {
    if (!editor) return;
    const { selection } = editor.state;
    const chain = editor.chain();
    if (selection instanceof NodeSelection) {
      chain.insertContentAt(selection.to, node);
    } else {
      chain.insertContent(node);
    }
    if (!node.attrs?.startsOpen) chain.focus();
    chain.run();
  }

  function toFile() {
    const manager = editor?.markdown;
    if (!editor || !manager) return null;
    const markdown = restoreSource(
      editor.getJSON().content ?? [],
      blocks.current,
      (node) => serializeNode(node as never, manager),
    );
    return `${frontmatter.current}${markdown}`;
  }

  async function save() {
    const content = toFile();
    if (content === null) return;
    const saved = await savePost(slug, {
      content,
      revision: revision.current,
    });
    revision.current = saved.revision;
    setStatus("保存しました");
  }

  function flush() {
    clearTimeout(timer.current);
    timer.current = undefined;
    saving.current = saving.current.then(save).catch(showError);
    return saving.current;
  }

  function scheduleSave() {
    setStatus("保存しています…");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  }

  useEffect(() => {
    const warnUnsaved = (event: BeforeUnloadEvent) => {
      if (timer.current !== undefined) event.preventDefault();
    };
    window.addEventListener("beforeunload", warnUnsaved);
    return () => window.removeEventListener("beforeunload", warnUnsaved);
  }, [timer]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-2xl bg-surface p-5">
        {FIELDS.map(({ key, label }) => (
          <label key={key} className="flex flex-col gap-1 text-xs">
            {label}
            <input
              value={fields[key]}
              onChange={(event) => {
                const { value } = event.target;
                setFields((current) => ({ ...current, [key]: value }));
                frontmatter.current = setField(frontmatter.current, key, value);
                scheduleSave();
              }}
              className="min-h-11 rounded-xl border border-line bg-background px-3 text-sm text-foreground-strong"
            />
          </label>
        ))}
      </div>

      <EditorContent editor={editor} />

      <div className="sticky bottom-24 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-3 md:bottom-4">
        {TEMPLATES.map(({ label, node }) => (
          <button
            key={label}
            type="button"
            onClick={() => insertBlock(node)}
            className={BUTTON}
          >
            {label}
          </button>
        ))}
        <output className="flex-1 px-2 text-xs">{status}</output>
        <button
          type="button"
          onClick={() => {
            const isDirty = timer.current !== undefined;
            (isDirty ? flush() : saving.current).then(onClose);
          }}
          className="min-h-11 rounded-xl bg-accent px-5 text-sm font-bold text-on-accent hover:bg-accent-hover"
        >
          編集を終える
        </button>
      </div>
    </div>
  );
}
