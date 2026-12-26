import { PostStats } from "@/components/blog/post-stats";
import { Image } from "@/components/ui/image";
import { SoundLink } from "@/components/ui/sound-link";
import { Tag } from "@/components/ui/tag";
import type { PostMeta } from "@/lib/blog";
import type { PostStat } from "@/lib/post-stats";

export function formatDate(date: string) {
  return date.replaceAll("-", ".");
}

const CARD_SIZES = "(min-width: 64rem) 37rem, (min-width: 48rem) 77vw, 153vw";

export function PostCard({ post, stat }: { post: PostMeta; stat?: PostStat }) {
  return (
    <SoundLink
      href={`/blog/${post.slug}`}
      className="group flex flex-col gap-3 transition-transform duration-fast ease-out active:scale-99"
    >
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-surface">
        {post.image ? (
          <Image
            image={post.image}
            alt=""
            sizes={CARD_SIZES}
            className="size-full object-cover transition-transform duration-slow ease-out group-hover:scale-105"
          />
        ) : (
          <span className="text-xs">画像</span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
        <p>
          {formatDate(post.date)}
          <span className="ml-2">{post.readingMinutes} min</span>
        </p>
        {stat ? <PostStats stat={stat} /> : null}
      </div>

      <h2 className="text-[1.0625rem] leading-[1.55] font-bold text-foreground-strong transition-colors duration-fast ease-out group-hover:text-accent">
        {post.title}
      </h2>

      <div className="flex gap-2">
        <Tag>{post.topic}</Tag>
      </div>
    </SoundLink>
  );
}
