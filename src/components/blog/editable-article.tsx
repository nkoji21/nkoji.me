import { lazy, type ReactNode, Suspense, useState } from "react";

import type { CompiledPost } from "@/lib/blog/compiled-posts";

const EditMode = import.meta.env.DEV
  ? lazy(() => import("@/editor/edit-mode"))
  : null;

export function EditableArticle({
  post: { meta },
  children,
}: {
  post: CompiledPost;
  children: ReactNode;
}) {
  const [isEditing, setIsEditing] = useState(false);
  if (!EditMode) return children;

  if (isEditing) {
    return (
      <Suspense>
        <EditMode
          slug={meta.slug}
          fields={{
            title: meta.title,
            description: meta.description ?? "",
            topic: meta.topic,
          }}
          onClose={() => location.reload()}
        />
      </Suspense>
    );
  }

  return (
    <>
      {children}
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="fixed right-6 bottom-24 z-40 min-h-11 rounded-full bg-accent px-5 font-bold text-on-accent shadow-md hover:bg-accent-hover md:bottom-6"
      >
        ここで編集する
      </button>
    </>
  );
}
