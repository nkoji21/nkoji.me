import type { Metadata } from "next";
import { Suspense } from "react";
import { PostList, PostListFromParams } from "@/components/blog/post-list";
import { SiteFooter } from "@/components/layout/site-footer";
import { SectionHeading } from "@/components/ui/section-heading";
import { getAllPostMeta } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "つくったものや学んだことの記録。",
};

export default async function BlogPage() {
  const posts = await getAllPostMeta();

  return (
    <>
      <div className="anim-stagger mx-auto flex w-full max-w-300 flex-1 flex-col gap-10 px-5 pt-12">
        <SectionHeading as="h1" eyebrow="かんがえたこと">
          Blog
        </SectionHeading>
        {/* 静的に書き出す HTML には絞り込みなしの一覧を入れ、読み込み後に ?topic= を反映する */}
        <Suspense fallback={<PostList posts={posts} />}>
          <PostListFromParams posts={posts} />
        </Suspense>
      </div>
      <SiteFooter />
    </>
  );
}
