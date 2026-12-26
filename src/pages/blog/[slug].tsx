import { ArticleBody } from "@/components/blog/article-body";
import { AuthorCard } from "@/components/blog/author-card";
import { BlogNav } from "@/components/blog/blog-nav";
import { CommentSection } from "@/components/blog/comment-section";
import { EditableArticle } from "@/components/blog/editable-article";
import { LikeButton } from "@/components/blog/like-button";
import { formatDate } from "@/components/blog/post-card";
import { PostNav } from "@/components/blog/post-nav";
import { ShareButton } from "@/components/blog/share-button";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { TocRail } from "@/components/blog/toc-rail";
import { ViewRecorder } from "@/components/blog/view-recorder";
import { Image } from "@/components/ui/image";
import { PhraseText } from "@/components/ui/phrase-text";
import type { CompiledPost } from "@/lib/blog/compiled-posts";
import { CONTENT_REPO_EDIT_BASE } from "@/lib/site";

export default function BlogPostPage({ post }: { post: CompiledPost }) {
  const { meta, toc } = post;

  return (
    <div className="mx-auto w-full max-w-300 flex-1 px-5 pt-12 xl:grid xl:grid-cols-[11.25rem_45rem_11.25rem] xl:justify-between">
      <ViewRecorder slug={meta.slug} />
      <aside className="hidden xl:block">
        <div className="sticky top-24 -ml-3 max-h-[calc(100dvh-8rem)] anim-rise overflow-y-auto pl-3">
          <BlogNav currentSlug={meta.slug} />
        </div>
      </aside>

      <div className="mx-auto flex w-full max-w-180 min-w-0 flex-col">
        <article className="flex flex-col">
          <header className="flex anim-rise flex-col items-center text-center">
            <p className="flex gap-3 text-xs">
              <span>
                {formatDate(meta.date)}
                <span className="ml-2">{meta.readingMinutes} min</span>
              </span>
              <span>{meta.topic}</span>
            </p>

            <h1 className="mt-3 text-2xl leading-[1.4] font-bold text-balance text-foreground-strong md:text-[2rem]">
              <PhraseText phrases={post.titlePhrases} />
            </h1>

            {meta.description ? (
              <p className="mt-3 text-balance md:text-lg">
                <PhraseText phrases={post.descriptionPhrases} />
              </p>
            ) : null}

            {meta.image ? (
              <div className="relative mt-7 aspect-[160/59] w-full overflow-hidden rounded-2xl border border-line bg-surface">
                <Image
                  image={meta.image}
                  alt=""
                  priority
                  sizes="(min-width: 45rem) 45rem, 100vw"
                  className="size-full object-cover"
                />
              </div>
            ) : null}
          </header>

          <div className="mt-12 xl:hidden">
            <TableOfContents items={toc} />
          </div>

          <div className="mt-10">
            <EditableArticle post={post}>
              <div className="prose">
                <ArticleBody nodes={post.nodes} />
              </div>
            </EditableArticle>
          </div>
        </article>

        <hr className="mt-14 border-line" />

        <div className="mt-8 flex flex-col gap-10">
          <div className="flex flex-col items-center gap-6">
            <LikeButton key={meta.slug} slug={meta.slug} />
            <div className="flex flex-wrap justify-center gap-3">
              <ShareButton title={meta.title} slug={meta.slug} />
              <a
                href={`${CONTENT_REPO_EDIT_BASE}/${meta.slug}.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm text-foreground-strong transition-[background-color,transform] duration-fast ease-out hover:bg-surface-hover active:scale-97"
              >
                この記事を編集する
              </a>
            </div>
          </div>

          <AuthorCard />
          <PostNav newer={post.newer} older={post.older} />
          <CommentSection key={meta.slug} slug={meta.slug} />
        </div>
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-24 max-h-[calc(100dvh-8rem)] anim-rise overflow-y-auto">
          <TocRail items={toc} />
        </div>
      </aside>
    </div>
  );
}
