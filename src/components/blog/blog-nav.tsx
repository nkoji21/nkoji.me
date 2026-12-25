import { Phrases } from "@/components/ui/phrases";
import { SoundLink } from "@/components/ui/sound-link";
import type { PostMeta } from "@/lib/blog";

const RECENT_COUNT = 5;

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
      className="block rounded-xl px-3 py-2 text-foreground transition-colors duration-fast ease-out hover:bg-background-hover hover:text-foreground-strong aria-[current=page]:bg-background-hover aria-[current=page]:text-foreground-strong"
    >
      <span className="line-clamp-2">{children}</span>
    </SoundLink>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-3 pt-6 pb-2 text-xs">{children}</p>;
}

export function BlogNav({
  posts,
  currentSlug,
}: {
  posts: PostMeta[];
  currentSlug: string;
}) {
  const recent = posts.slice(0, RECENT_COUNT);
  const topics = [...new Set(posts.map((post) => post.topic))];

  return (
    <nav aria-label="ブログ" className="-ml-3 text-sm">
      <NavLink href="/blog">すべての記事</NavLink>

      <GroupLabel>最近の記事</GroupLabel>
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
