import { PostListFromParams } from "@/components/blog/post-list";
import { SectionHeading } from "@/components/ui/section-heading";
import { data as posts } from "@/lib/blog/posts.data";

export default function BlogPage() {
  return (
    <div className="mx-auto flex w-full max-w-300 flex-1 anim-stagger flex-col gap-10 px-5 pt-12">
      <SectionHeading as="h1" eyebrow="かんがえたこと">
        Blog
      </SectionHeading>
      <PostListFromParams posts={posts} />
    </div>
  );
}
