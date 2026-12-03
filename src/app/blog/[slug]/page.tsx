import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AuthorCard } from "@/components/blog/author-card";
import { BlogNav } from "@/components/blog/blog-nav";
import { formatDate } from "@/components/blog/post-card";
import { PostNav } from "@/components/blog/post-nav";
import { ShareButton } from "@/components/blog/share-button";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { TocRail } from "@/components/blog/toc-rail";
import { SiteFooter } from "@/components/layout/site-footer";
import { Phrases } from "@/components/ui/phrases";
import { getAllPostMeta, getPost } from "@/lib/blog";
import { renderMarkdown } from "@/lib/blog/render";
import { CONTENT_REPO_EDIT_BASE } from "@/lib/site";

export async function generateStaticParams() {
  return (await getAllPostMeta()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};

  const { description } = post.meta;
  const path = `/blog/${post.meta.slug}`;

  return {
    title: post.meta.title,
    // 未設定ならルートの説明文が継承される
    ...(description && { description }),
    // ルートの "/" を記事ごとの URL で上書きする
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: post.meta.title,
      ...(description && { description }),
      url: path,
      type: "article",
      publishedTime: post.meta.date,
    },
    // 記事の OGP は横長なので、正方形前提で summary にしている
    // ルートの設定をここで戻す
    twitter: {
      card: "summary_large_image",
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const [{ content, toc }, posts] = await Promise.all([
    renderMarkdown(post.body),
    getAllPostMeta(),
  ]);
  const { meta } = post;

  return (
    <>
      {/*
        幅が 1280px 以上では、左にブログのナビ、右にもくじを置いた 3 列にする。
        それより狭いときは本文だけの 1 列にして、もくじは本文の前に置く。
        左右の列は本文の高さまで伸ばし、中身を sticky で追従させる。
        本文との間は 40px 空ける。見出しのリンクのコピー（HeadingLink）がこの余白に出るため
      */}
      <div className="mx-auto w-full max-w-300 flex-1 px-5 pt-12 xl:grid xl:grid-cols-[11.25rem_45rem_11.25rem] xl:justify-between">
        <aside className="hidden xl:block">
          {/*
            ナビの項目は文字を「Home」と揃えるため左に 12px はみ出す。
            スクロールの箱はその分を切り落として横スクロールにするので、箱にも同じ余白を持たせる
          */}
          <div className="anim-rise sticky top-24 -ml-3 max-h-[calc(100dvh-8rem)] overflow-y-auto pl-3">
            <BlogNav posts={posts} currentSlug={meta.slug} />
          </div>
        </aside>

        {/*
          入場アニメは記事全体ではなく、記事ヘッダーだけに当てる。
          animation の付いた要素は position: fixed の基準になるため、
          本文（画像の拡大オーバーレイを含む）を巻き込むと全画面に広がらなくなる
        */}
        <div className="mx-auto flex w-full min-w-0 max-w-180 flex-col">
          <article className="flex flex-col">
            <header className="anim-rise flex flex-col items-center text-center">
              <p className="flex gap-3 text-xs">
                <span>
                  {formatDate(meta.date)}
                  <span className="ml-2">{meta.readingMinutes} min</span>
                </span>
                {/* タグは目立たせず、日付と同じ文字で添える */}
                <span>{meta.topic}</span>
              </p>

              {/* 中央寄せで行の長さが偏らないよう、文節の切れ目でだけ折り返して長さを揃える */}
              <h1 className="mt-3 text-balance font-bold text-2xl text-foreground-strong leading-[1.4] md:text-[2rem]">
                <Phrases text={meta.title} />
              </h1>

              {meta.description ? (
                <p className="mt-3 text-balance md:text-lg">
                  <Phrases text={meta.description} />
                </p>
              ) : null}

              {/* 表紙は 1600×590 で作る。一覧のカード（16:9）では左右が切れる */}
              {meta.image ? (
                <div className="relative mt-7 aspect-[160/59] w-full overflow-hidden rounded-2xl border border-line bg-surface">
                  <Image
                    src={meta.image}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 45rem) 45rem, 100vw"
                    className="object-cover"
                  />
                </div>
              ) : null}
            </header>

            <div className="mt-12 xl:hidden">
              <TableOfContents items={toc} />
            </div>

            <div className="prose mt-10">{content}</div>
          </article>

          <hr className="mt-14 border-line" />

          <div className="mt-8 flex flex-col gap-10">
            <div className="flex flex-wrap items-center gap-3">
              <ShareButton title={meta.title} slug={meta.slug} />
              <a
                href={`${CONTENT_REPO_EDIT_BASE}/${meta.slug}.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-xl border border-line px-4 py-2.25 text-foreground-strong text-xs transition-[background-color,transform] duration-fast ease-out hover:bg-surface-hover active:scale-97"
              >
                この記事を編集する
              </a>
            </div>

            <AuthorCard />
            <PostNav newer={post.newer} older={post.older} />
          </div>
        </div>

        <aside className="hidden xl:block">
          <div className="anim-rise sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto">
            <TocRail items={toc} />
          </div>
        </aside>
      </div>
      <SiteFooter />
    </>
  );
}
