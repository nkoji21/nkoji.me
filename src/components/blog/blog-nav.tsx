import { Phrases } from "@/components/ui/phrases";
import { SoundLink } from "@/components/ui/sound-link";
import type { PostMeta } from "@/lib/blog";

const RECENT_COUNT = 5;

/** 一覧をこのトピックで絞り込んだ状態で開く */
function topicHref(topic: string) {
  return `/blog?topic=${encodeURIComponent(topic)}`;
}

function NavLink({
  href,
  current = false,
  children,
}: {
  href: string;
  current?: boolean;
  children: React.ReactNode;
}) {
  return (
    <SoundLink
      href={href}
      aria-current={current ? "page" : undefined}
      className="block rounded-xl px-3 py-1 text-foreground transition-colors duration-fast ease-out hover:bg-background-hover hover:text-foreground-strong aria-[current=page]:bg-background-hover aria-[current=page]:text-foreground-strong"
    >
      {/* 長い記事名は 2 行まで出して省略する */}
      <span className="line-clamp-2">{children}</span>
    </SoundLink>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-3 pt-6 pb-1 text-xs">{children}</p>;
}

/**
 * 記事ページの左に置くナビ。
 * 読みながら、一覧へ戻る・ほかの記事へ移る・同じトピックの記事を探す、ができるようにする。
 */
export function BlogNav({
  posts,
  currentSlug,
}: {
  posts: PostMeta[];
  currentSlug: string;
}) {
  const recent = posts.slice(0, RECENT_COUNT);
  // 日付の新しい順に並んでいるので、最近書いたトピックほど上に来る
  const topics = [...new Set(posts.map((post) => post.topic))];

  return (
    // 文字の左端をヘッダーの「Home」と揃えるため、項目の余白ぶん左へ出す。
    // 右は本文との間を空けておくため出さない
    <nav aria-label="ブログ" className="-ml-3 text-sm">
      <NavLink href="/blog">すべての記事</NavLink>

      <GroupLabel>最近の記事</GroupLabel>
      {/* 現在地とホバーの背景が隣り合っても、くっつかないよう隙間を空ける */}
      <ul className="flex flex-col gap-1">
        {recent.map((post) => (
          <li key={post.slug}>
            <NavLink
              href={`/blog/${post.slug}`}
              current={post.slug === currentSlug}
            >
              <Phrases text={post.title} />
            </NavLink>
          </li>
        ))}
      </ul>

      <GroupLabel>トピック</GroupLabel>
      <ul className="flex flex-col gap-1">
        {topics.map((topic) => (
          <li key={topic}>
            <NavLink href={topicHref(topic)}>{topic}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
