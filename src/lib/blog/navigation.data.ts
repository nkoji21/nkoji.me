import { defineLoader } from "../../../plugins/build-data";
import { splitPhrases } from "../phrases";
import { getAllPostMeta } from ".";

const RECENT_COUNT = 5;

export type BlogNavigation = {
  recent: { slug: string; titlePhrases: string[] }[];
  topics: string[];
};

declare const data: BlogNavigation;
export { data };

export default defineLoader<BlogNavigation>({
  async load() {
    const posts = await getAllPostMeta();
    return {
      recent: posts.slice(0, RECENT_COUNT).map(({ slug, title }) => ({
        slug,
        titlePhrases: splitPhrases(title),
      })),
      topics: [...new Set(posts.map(({ topic }) => topic))],
    };
  },
});
